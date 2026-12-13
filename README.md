# Zero To · LMS

Next.js (App Router) + TypeScript + Tailwind front end for the Zero To founder programme: student, trainer and admin surfaces, Arabic RTL first.
The backend is built separately; this repo talks to it through one typed API layer. See `docs/api-contract.md`.

## Run

```bash
npm install
npm run dev        # http://localhost:3000 -> public landing at /
npm run build      # production build (no warnings)
npm start          # serve the build
npm run typecheck  # tsc --noEmit
```

Environment:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the API. No trailing slash. |
| `NEXT_PUBLIC_API_MODE` | `live` forces the real API in development. `mock` keeps the design mock in a production build (design review only). Unset = live in production, mock in development. |
| `NEXT_PUBLIC_DEMO_STATE` | `loading`, `empty` or `error` to review those states in the mock. |
| `NEXT_PUBLIC_LOCALE` | `ar` (default) or `en`. The English build uses the same components, keys and layout with `dir="ltr"`. |

Build the English version: `NEXT_PUBLIC_LOCALE=en npm run build`.
Fonts: Noto Sans Arabic and Noto Kufi Arabic are committed under `public/fonts/` (arabic + latin subsets, variable
weight) and declared with `@font-face` in `app/globals.css`, so the build never calls a font CDN.

Dark mode: the theme toggle in the top bar flips the `dark` class on `<html>` and remembers the choice; `?theme=dark` in the URL forces it for a screenshot. All colours come from the token variables in `app/globals.css`.

## Routes

| Route | Role | Status |
| --- | --- | --- |
| `/` | public | landing page (no auth); its entry button goes to `/student`, the free-assessment band goes to `/assess` |
| `/assess` | public | free assessment, step 1: the founder's story plus optional files |
| `/assess/analysis` | public | step 2: what the reader is pulling out of each file |
| `/assess/questions` | public | step 3: one adaptive question per screen, with «مش متأكد» on every one |
| `/assess/result` | public | step 4: score and three gaps with evidence; `above` books a call, `below` shows the basics track |
| `/assess/book` | public | step 5: day, time, confirmation |
| `/student` | student | dashboard |
| `/student/tasks` | student | tasks + task detail |
| `/student/sessions` | student | sessions |
| `/student/submissions` | student | submissions |
| `/student/assess`, `/student/result` | student | top-bar-only flow |
| `/student/assistant` | student | the task screen with the assistant panel beside it |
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
app/                 routes; one layout per role, RTL root layout with the two Google fonts
components/shell/    Sidebar, Topbar, AppShell (client, active nav state)
components/screens/  one folder per role plus the public landing and the assessment funnel
                     (components/screens/assess holds the five public steps); presentational only, no data access
components/screens/ai the three assistant surfaces: student, coach, admin
components/ui/       StatusChip, Kpi
components/states/   Loading, Empty, Failed (wired through loading.tsx / error.tsx)
lib/api/             the only data seam: client.ts (fetch), index.ts (typed functions), mock/ (development only)
app/actions.ts       server actions for every mutation, calling lib/api
lib/i18n.ts          picks the active locale; screens import their strings from here
lib/types.ts         every entity shape and API view model, documented
lib/format.ts        all date, number and score formatting
lib/due.ts           due-date wording
i18n/ar, i18n/en     every user-facing string, typed so a missing English key fails the build
docs/api-contract.md the contract the backend is built against
```

## Data rules

- No screen imports mock data or calls `fetch`. Screens call `lib/api` only.
- Every `lib/api` function returns a type from `lib/types.ts` and throws `ApiError` (status, message, code) on failure.
- The mock lives in `lib/api/mock/` and is imported only from the development branch of `lib/api/index.ts`, so production builds never load it.
- Errors render through `components/states/Failed` on every route; empty and loading are real network states, not simulated UI.
