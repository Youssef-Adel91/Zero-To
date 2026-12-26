# Zero To · LMS

Next.js (App Router) + TypeScript + Tailwind front end for the Zero To founder programme: student, trainer and admin surfaces, Arabic RTL first.
The backend runs on Supabase (Postgres, Auth, Storage); the SQL is in `supabase/migrations/` and the app reaches it through one typed API layer. See `docs/backend.md` for setup and `docs/api-contract.md` for the shapes.

## Run

```bash
npm install
npm run dev        # http://localhost:3000 -> public landing at /
npm run build      # production build (no warnings)
npm start          # serve the build
npm run typecheck  # tsc --noEmit
npm run lint       # next lint (next/core-web-vitals)
npm run ai:eval    # the assistant's rules against evals/assistant-policy.json
```

Environment:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. With the anon key set, the live backend is Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon or publishable key (public by design; RLS and the function grants decide what it reaches). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only, never `NEXT_PUBLIC_`. Verifies and deletes pending uploads; uploads fail without it. Mark it Sensitive on Vercel. |
| `NEXT_PUBLIC_API_MODE` | Leave it empty. With the two Supabase values set, the app runs live, sign-in included, in development and production. `mock` forces the design mock with sign-in off (design review only); `live` forces the live backend. |
| `NEXT_PUBLIC_API_URL` | Only for a separate HTTP API that follows `docs/api-contract.md` instead of Supabase. No trailing slash. |
| `NEXT_PUBLIC_DEMO_STATE` | `loading`, `empty` or `error` to review those states in the mock. |
| `NEXT_PUBLIC_LOCALE` | `ar` (default) or `en`. The English build uses the same components, keys and layout with `dir="ltr"`. |

Copy `.env.example` to `.env.local` and fill in the Supabase values. The service_role key stays on the server: never give it a `NEXT_PUBLIC_` name (`npm run check:server-only` guards this). Never put the database password in this app.

All `NEXT_PUBLIC_*` values are baked in when the app is built. On Vercel or any host, set them in the project's environment variables before the build, and rebuild after you change one. Then add `https://<your-domain>/auth/callback` to Redirect URLs in Supabase (Authentication > URL Configuration), or the confirmation email will not sign anyone in. See `docs/backend.md`.

Build the English version: `NEXT_PUBLIC_LOCALE=en npm run build`.
Fonts: Noto Sans Arabic and Noto Kufi Arabic are committed under `public/fonts/` (arabic + latin subsets, variable
weight) and declared with `@font-face` in `app/globals.css`, so the build never calls a font CDN.

Theme: light by default. The toggle in the top bar flips the `dark` class on `<html>` and remembers the choice; `?theme=dark` in the URL forces it for a screenshot. Colours come from the token variables in `app/globals.css`; every size, spacing, radius and width comes from a key in `tailwind.config.ts`. Screens use no arbitrary values (`text-[13px]`) and no hex.

## Routes

| Route | Role | Status |
| --- | --- | --- |
| `/` | public | landing page (no auth); its entry button goes to `/student`, the free-assessment band goes to `/assess` |
| `/assess` | public | free assessment, step 1: the founder's story (at least three lines) plus optional files, uploaded one by one to `POST /uploads` |
| `/assess/analysis` | public | step 2: each file's state, percentage and what is being read; «كمّل» stays hidden while reading |
| `/assess/questions` | public | step 3: one adaptive question per screen, with «مش متأكد» on every one |
| `/assess/result` | public | step 4: score and three gaps with evidence; `above` books a call, `below` shows the basics track |
| `/assess/book` | public | step 5: day, time, confirmation; a slot taken meanwhile comes back as 409 with a clear message |
| `/student` | student | dashboard |
| `/student/tasks` | student | tasks + task detail |
| `/student/sessions` | student | sessions |
| `/student/submissions` | student | submissions |
| `/student/assess`, `/student/result` | student | top-bar-only flow |
| `/student/assistant` | student | the task screen with the assistant beside it: it answers, shows its trace and cost, and stops at the cap |
| `/student/reports`, `/student/peers`, `/student/settings` | student | reserved |
| `/trainer` (= queue), `/trainer/queue` | trainer | review queue |
| `/trainer/grade/[submissionId]` | trainer | grading screen with rubric and server action |
| `/trainer/ai` | trainer | grading screen with the assistant's draft feedback |
| `/trainer/cohort` | trainer | cohort table |
| `/admin`, `/admin/overview` | admin | overview and actions |
| `/admin/payments` | admin | invoices and collections |
| `/admin/cohorts` | admin | cohorts, seats and collections |
| `/admin/insights` | admin | weekly insights: the numbers, the summary, three suggested interventions |

## Folder map

```
app/                 routes; one layout per role (each reads its sidebar from getShell), RTL root layout,
                     loading/error per route group, root error and not-found
components/shell/    Sidebar, Topbar, AppShell (client, active nav state)
components/screens/  one folder per role plus the public landing and the assessment funnel
                     (components/screens/assess holds the five public steps); presentational only, no data access
components/screens/ai the three assistant surfaces: student, coach, admin
components/ui/       StatusChip, Kpi
components/states/   Loading, Empty, Failed (wired through loading.tsx / error.tsx)
lib/api/             the only data seam: client.ts (fetch), index.ts (typed functions), mock/ (when no backend is set)
app/actions.ts       server actions for every mutation, calling lib/api
lib/i18n.ts          picks the active locale; screens import their strings from here
lib/types.ts         every entity shape and API view model, documented
lib/uploads.ts       upload limits and accepted types, shared by the form and the server action
lib/ai/policy.ts     what the assistant does with a question before any model call (handoff / no_write / explain)
evals/               the assistant's test cases (20 to 50), run by npm run ai:eval
lib/format.ts        all date, number and score formatting
lib/due.ts           due-date wording
i18n/ar, i18n/en     every user-facing string, typed so a missing English key fails the build
docs/api-contract.md the contract the backend is built against
tailwind.config.ts   design tokens: colour, type scale, spacing, radius, widths, shadows
```

## Data rules

- No screen imports mock data or calls `fetch`. Screens call `lib/api` only.
- Every `lib/api` function returns a type from `lib/types.ts` and throws `ApiError` (status, message, code) on failure.
- The mock lives in `lib/api/mock/` and is imported only from the mock branch of `lib/api/index.ts`.
- Errors render through `components/states/Failed` on every route; empty and loading are real network states, not simulated UI.

## AI rules

- No number, price, name or date without data: the assistant says «مش متأكد» and passes the question to a person (`handoff: true` on the message).
- Every conversation carries its full trace (steps, tools, time, cost). The screens show it under each assistant.
- Each conversation has a cost cap. When the next reply would pass it, the conversation stops and says so.
- Conversations are stored per client; one client never reads another's.
- The assistant assists only: the student's explains and never writes the work, the coach's draft is edited and sent by the coach, the admin summary's figures come from the cohort data.
- No change to the assistant's rules or prompt without its test set: `npm run ai:eval` must pass.

## Not built yet

- A real model behind the assistant. Replies come from a fixed set picked by `lib/ai/policy.ts`; the trace, cap and handoff are real. See `docs/backend.md`.
  The separate intelligence layer (`lib/intelligence`, ten operations) does call a real model: `openai/gpt-oss-120b`
  on Groq's free tier, with `gemini-3.1-flash-lite` as an automatic fallback when Groq's limit runs out. The order is
  configuration (`ZT_INTELLIGENCE_CHAIN`), not code, and each provider gets a bounded slice of the 45-second
  budget so a hung provider cannot take the feature down with it. A local Ollama model stays available to anyone who names it, but
  it is not in the default path: it cannot meet the 45-second budget on this hardware. `docs/phase-1-intelligence.md`
  holds the measured comparison, each free tier's real ceiling (Groq 10 requests a minute and 100 a day; Gemini's own
  daily cap), and the self-host escape hatch. Two free tiers extend capacity; they do not remove the ceiling.
- Payments. `/admin/payments` reads invoices from the database; nothing charges anyone, and invoices are added by hand for now.
- Email reminders to inactive students. They need SMTP set up in Supabase first; the admin action opens the cohorts screen instead.
- Editing a cohort's tasks and sessions from the app. A new cohort is copied from an existing one; changes go through the Supabase Table Editor. The session join link is the `join_url` column on `sessions`.
