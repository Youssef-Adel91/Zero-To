import type { LandingDict } from '@/i18n/ar/landing'

const en: LandingDict = {
  nav: { login: 'Open the platform', pickTitle: 'Who are you?', pickNote: 'Demo mode: pick a role and see its screens. No sign-up or real account.', close: 'Close' },
  roles: {
    student: { title: 'Student', body: 'The current task, its due date, and submissions that came back with notes.' },
    trainer: { title: 'Coach', body: 'A queue of submissions waiting, grading with scores and notes, and the cohort to follow.' },
    admin: { title: 'Operations', body: 'Cohorts, seats and collection, and what needs action today.' },
  },
  hero: {
    kicker: 'Founder programme',
    title1: 'From an idea on paper',
    title2: 'to a company that earns',
    lead: 'One task a week, a submission, and written feedback from a coach. You know where you are, what is missing, and what came back.',
    cta: 'Open the platform',
    note: 'Demo mode · pick a role and see the screens',
    art: 'Student screen · sample data',
  },
  stats: [
    { value: '12', label: 'weeks per cohort' },
    { value: '3', label: 'roles in the product' },
    { value: '6', label: 'grading axes' },
    { value: '12', label: 'tasks per student' },
  ],
  how: {
    title: 'How it works',
    lead: 'Three steps, each with a written output.',
    steps: [
      { n: '01', title: 'Starting assessment', body: 'Ten questions show where your idea stands, with a score and the first thing to work on.' },
      { n: '02', title: 'The week plan', body: 'One task a week with a due date, spelling out what is asked and what is graded.' },
      { n: '03', title: 'Written review', body: 'Every submission comes back with a score and notes, plus a weekly session on where you stopped.' },
    ],
  },
  map: {
    title: 'Your path across 12 weeks',
    lead: 'From assessment to graduation, every week has a written output.',
    task: 'task',
    submit: 'submission',
    review: 'review',
    foot: '6 axes · review on every submission · a session every week',
  },
  who: {
    title: 'Who it is for',
    lead: 'For people building something others use, who need to know where the money comes from.',
    points: [
      'A technical product builder: code or a prototype exists, the market is the open question.',
      'A founder at the start: thinking about a company and not wanting to start wrong.',
      'A small team: two or three sharing the work and needing order and review.',
    ],
  },
  rolesSection: { title: 'The three roles', lead: 'Each role sees only its own work, with no links between them.', see: 'See the screen' },
  faq: {
    title: 'Questions',
    lead: 'Questions that come up before signing up.',
    items: [
      { q: 'Do I need a ready idea?', a: 'No. The assessment starts from what you have, and shows where to begin if you have no idea yet.' },
      { q: 'Is it online or in person?', a: 'Fully online: tasks and submissions on the platform, the weekly session is a call at a fixed time.' },
      { q: 'How much time does it take?', a: 'Six to eight hours a week, spread over short tasks.' },
      { q: 'Is this platform live?', a: 'This is the first build of the interface, running on sample data. Sign-up and accounts are being built in the backend.' },
    ],
  },
  band: {
    eyebrow: 'Free assessment',
    title: 'Three minutes to see where the company stands',
    lead: 'Not a form. Describe the business in your own words, attach anything you have (deck, financials, an ad screenshot), and the AI builds its questions from what you sent and returns a score with three gaps, each with evidence.',
    points: [
      'You write six to eight lines about the company, there is no fixed list',
      'Questions are built from your answers and files, one per screen',
      'The result: a score and three gaps, each with a quote from your words or your file',
    ],
    cta: 'Start the assessment',
    secondary: 'See how it works',
    meta: 'No sign-up · no payment',
    preview: {
      badge: 'Preview',
      title: 'Nawah report · three gaps',
      score: '78',
      scoreNote: 'out of 100 · ready for the next stage',
      gaps: ['No clear path from an enquiry to a customer', 'Two different prices for the same plan', 'No number for the cost of a customer'],
      foot: 'Every gap is tied to evidence in your files',
    },
  },
  footer: { line: 'Zero To · Cairo', note: 'First interface build · sample data', enter: 'Open the platform' },
}
export default en
