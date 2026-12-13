-- Zero To LMS: core schema.
-- Tables live in `public` (behind row-level security). Helpers that must not be
-- callable over the API live in `private`, which PostgREST does not expose.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

create type public.app_role as enum ('student', 'trainer', 'admin');
create type public.submission_state as enum ('draft', 'reviewing', 'returned', 'graded');
create type public.upload_status as enum ('pending', 'stored');
create type public.ai_state as enum ('open', 'capped');

-- ---------------------------------------------------------------- people

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'student',
  full_name text not null default '',
  short_name text,
  title text,
  last_active_at timestamptz,
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'One row per signed-up user. role is set by an admin, never by the user.';

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  badge_short text not null default '',
  track_id uuid references public.tracks (id),
  starts_on date not null,
  ends_on date not null,
  weeks int not null check (weeks > 0),
  axis_count int not null default 6,
  span_weeks int not null default 2,
  total_tasks int not null default 12,
  seats_total int not null default 20,
  currency text not null default 'EGP',
  auto_enroll boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
comment on column public.cohorts.auto_enroll is 'New sign-ups are enrolled here automatically. Keep it on one cohort at most.';
create unique index cohorts_one_auto_enroll on public.cohorts (auto_enroll) where auto_enroll;

create table public.cohort_trainers (
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  trainer_id uuid not null references public.profiles (id) on delete cascade,
  primary key (cohort_id, trainer_id)
);
create index on public.cohort_trainers (trainer_id);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.profiles (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  track_id uuid references public.tracks (id),
  enrolled_at timestamptz not null default now()
);
create index on public.enrollments (cohort_id);
create index on public.enrollments (track_id);

-- ---------------------------------------------------------------- programme

create table public.axes (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  name text not null,
  position int not null default 0
);
create index on public.axes (cohort_id);

create table public.axis_scores (
  student_id uuid not null references public.profiles (id) on delete cascade,
  axis_id uuid not null references public.axes (id) on delete cascade,
  week int not null check (week > 0),
  score numeric(3, 1) not null check (score between 0 and 10),
  primary key (student_id, axis_id, week)
);
create index on public.axis_scores (axis_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  axis_id uuid references public.axes (id) on delete set null,
  week int not null check (week > 0),
  position int not null default 0,
  title text not null,
  brief text not null default '',
  due_at timestamptz,
  graded_by_trainer boolean not null default true
);
create index on public.tasks (cohort_id);
create index on public.tasks (axis_id);

create table public.task_steps (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  position int not null default 0,
  text text not null,
  progress_total int check (progress_total > 0)
);
create index on public.task_steps (task_id);

create table public.step_progress (
  student_id uuid not null references public.profiles (id) on delete cascade,
  step_id uuid not null references public.task_steps (id) on delete cascade,
  done_count int not null default 0,
  completed_at timestamptz,
  primary key (student_id, step_id)
);
create index on public.step_progress (step_id);

create table public.rubric_criteria (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  position int not null default 0,
  name text not null,
  hint text not null default '',
  max_score int not null default 10
);
create index on public.rubric_criteria (task_id);

-- ---------------------------------------------------------------- files

create table public.uploads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete cascade,
  visitor_hash text,
  object_path text not null unique,
  name text not null,
  size_kb int not null check (size_kb between 1 and 10240),
  mime_type text not null,
  status public.upload_status not null default 'pending',
  created_at timestamptz not null default now(),
  check ((owner_id is null) <> (visitor_hash is null))
);
comment on table public.uploads is 'Every stored file. A signed-in user owns theirs; a public-funnel visitor is known only by the hash of their cookie token.';
create index on public.uploads (owner_id);
create index on public.uploads (visitor_hash);

-- ---------------------------------------------------------------- work

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  version int not null check (version > 0),
  state public.submission_state not null default 'draft',
  summary text not null default '',
  body text,
  file_id uuid references public.uploads (id) on delete set null,
  missing text,
  saved_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric(3, 1) check (score between 0 and 10),
  note text,
  graded_by uuid references public.profiles (id) on delete set null,
  graded_at timestamptz,
  unique (task_id, student_id, version)
);
-- The contract's 409: one version in review per student and task, enforced here.
create unique index submissions_one_in_review on public.submissions (task_id, student_id) where state = 'reviewing';
create index on public.submissions (student_id);
create index on public.submissions (file_id);
create index on public.submissions (graded_by);
create index on public.submissions (state, submitted_at);

create table public.rubric_scores (
  submission_id uuid not null references public.submissions (id) on delete cascade,
  criterion_id uuid not null references public.rubric_criteria (id) on delete cascade,
  score numeric(3, 1) not null check (score between 0 and 10),
  primary key (submission_id, criterion_id)
);
create index on public.rubric_scores (criterion_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.submissions (id) on delete cascade,
  trainer_id uuid references public.profiles (id) on delete set null,
  quote_before text not null default '',
  quote_mark text not null default '',
  quote_after text not null default '',
  points text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.reviews (trainer_id);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  trainer_id uuid references public.profiles (id) on delete set null,
  title text not null,
  starts_at timestamptz not null,
  minutes int not null default 45 check (minutes > 0),
  mode text not null default 'online' check (mode in ('online', 'in-person')),
  prep_task_id uuid references public.tasks (id) on delete set null,
  agenda text[] not null default '{}',
  has_notes boolean not null default false,
  has_recording boolean not null default false
);
create index on public.sessions (cohort_id, starts_at);
create index on public.sessions (trainer_id);
create index on public.sessions (prep_task_id);

create table public.session_scores (
  session_id uuid not null references public.sessions (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  score numeric(3, 1) check (score between 0 and 10),
  primary key (session_id, student_id)
);
create index on public.session_scores (student_id);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text not null unique,
  student_id uuid not null references public.profiles (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  period text not null default '',
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'EGP',
  issued_at timestamptz not null default now(),
  due_at timestamptz not null,
  paid_at timestamptz
);
create index on public.invoices (student_id);
create index on public.invoices (cohort_id);

-- ---------------------------------------------------------------- in-portal diagnostic

create table public.diag_axes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position int not null default 0,
  note_low text not null default '',
  note_mid text not null default '',
  note_high text not null default ''
);

create table public.diag_questions (
  id uuid primary key default gen_random_uuid(),
  axis_id uuid not null references public.diag_axes (id) on delete cascade,
  position int not null unique,
  text text not null,
  seconds int not null default 90
);
create index on public.diag_questions (axis_id);

create table public.diag_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.diag_questions (id) on delete cascade,
  position int not null default 0,
  text text not null,
  points int not null default 0 check (points between 0 and 2)
);
create index on public.diag_options (question_id);

create table public.diag_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score int
);

create table public.diag_answers (
  attempt_id uuid not null references public.diag_attempts (id) on delete cascade,
  question_id uuid not null references public.diag_questions (id) on delete cascade,
  option_id uuid not null references public.diag_options (id) on delete cascade,
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create index on public.diag_answers (question_id);
create index on public.diag_answers (option_id);

-- ---------------------------------------------------------------- public funnel

create table public.assess_question_bank (
  id text primary key,
  position int not null unique,
  axis text not null,
  text text not null,
  why text not null,
  gap_title text not null,
  gap_body text not null
);
comment on column public.assess_question_bank.why is 'May use {story} (the founder''s first line) and {file} (their first file name).';

create table public.assess_sessions (
  id uuid primary key default gen_random_uuid(),
  visitor_hash text not null,
  story text not null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index on public.assess_sessions (visitor_hash, created_at desc);

create table public.assess_session_files (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.assess_sessions (id) on delete cascade,
  upload_id uuid references public.uploads (id) on delete set null,
  position int not null,
  name text not null,
  size_kb int not null,
  mime_type text
);
create index on public.assess_session_files (session_id);
create index on public.assess_session_files (upload_id);

create table public.assess_answers (
  session_id uuid not null references public.assess_sessions (id) on delete cascade,
  question_id text not null references public.assess_question_bank (id),
  text text not null default '',
  unsure boolean not null default false,
  answered_at timestamptz not null default now(),
  primary key (session_id, question_id)
);
create index on public.assess_answers (question_id);

create table public.interview_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null unique,
  minutes int not null default 30,
  place text not null default 'أونلاين · رابط في الميل'
);

create table public.assess_bookings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.assess_sessions (id) on delete cascade,
  -- The contract's 409: a slot holds one booking, enforced here.
  slot_id uuid not null unique references public.interview_slots (id) on delete cascade,
  booked_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- AI

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  surface text not null check (surface in ('student', 'coach', 'admin')),
  task_id uuid references public.tasks (id) on delete set null,
  state public.ai_state not null default 'open',
  cap_usd numeric(8, 4) not null default 0.05,
  created_at timestamptz not null default now()
);
create index on public.ai_conversations (owner_id, surface);
create index on public.ai_conversations (task_id);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  sender text not null check (sender in ('assistant', 'me')),
  text text not null,
  handoff boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);
create index on public.ai_messages (conversation_id, created_at);

create table public.ai_trace_steps (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  kind text not null check (kind in ('model', 'tool')),
  name text not null,
  ms int not null default 0,
  cost_usd numeric(8, 4) not null default 0,
  created_at timestamptz not null default clock_timestamp()
);
create index on public.ai_trace_steps (conversation_id, created_at);

create table public.ai_canned_replies (
  decision text primary key check (decision in ('explain', 'no_write', 'handoff')),
  text text not null,
  cost_usd numeric(8, 4) not null default 0.006
);
comment on table public.ai_canned_replies is 'Stand-in replies until a model is wired. lib/ai/policy.ts picks the decision.';
