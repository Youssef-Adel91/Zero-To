# Idea journey (gate, four weeks, decision)

Routes: `/` landing, `/journey` (participant), `/journey/gate`, `/journey/task/[key]`,
`/founders` (admin decides gate applications), `/coach` (trainer or admin reviews tasks).
`/assess` redirects to `/journey/gate`. The older `/student` portal is still there.

- Gate rules: `lib/zt/gate.ts`. Verdicts are computed from the answers, never stored.
- Participant profile for the coach: `lib/zt/profile.ts`.
- Weeks, tasks, coach behaviour and hint ladders: `lib/zt/program.ts`.
- Model call: `lib/zt/coach.ts` (`ANTHROPIC_API_KEY`, `ZT_COACH_MODEL`). No key: fixed hints.
- Database: `supabase/migrations/20261225000000_journey.sql`.
- Tests: `tests/zt-gate.test.mjs`.

An admin opens the four weeks for a participant from `/founders/[id]`.
New screens are Arabic only; price is not shown anywhere (not decided).
