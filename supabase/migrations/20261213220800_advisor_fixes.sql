-- Advisor follow-up (performance): cover the cohorts -> tracks foreign key.
create index if not exists cohorts_track_id_idx on public.cohorts (track_id);

-- The funnel and internal tables below have RLS on and no policies on purpose:
-- nobody reads them directly; only the SECURITY DEFINER functions in
-- api_funnel / api_ai do, and those check the visitor token or the caller.
comment on table public.assess_sessions is 'Funnel session. No direct access; read through assess_* functions only.';
comment on table public.assess_answers is 'Funnel answers. No direct access; read through assess_* functions only.';
comment on table public.assess_session_files is 'Funnel files. No direct access; read through assess_* functions only.';
comment on table public.assess_bookings is 'Funnel bookings. No direct access; read through assess_* functions only.';
comment on table public.assess_question_bank is 'Funnel questions. No direct access; read through assess_* functions only.';
comment on table public.interview_slots is 'Interview slots. No direct access; read through assess_booking only.';
comment on table public.ai_canned_replies is 'Assistant replies. No direct access; used by me_assistant_ask only.';
