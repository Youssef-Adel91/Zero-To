import type { LandingDict } from '@/i18n/ar/landing'

/** English build of the landing page. The Arabic file is the source of truth. */
const en: LandingDict = {
  meta: {
    title: 'Zero To — Founders programme',
    description: 'A task every week, a submission, and a written review from a coach. Know where you stand, what is missing, and what paid off.',
  },
  skip: 'Skip to content',
  nav: {
    label: 'Page sections',
    links: [
      { href: '#assess', label: 'Free assessment' },
      { href: '#how', label: 'How it works' },
      { href: '#who', label: 'Who it is for' },
      { href: '#faq', label: 'Questions' },
    ],
    signIn: 'Sign in',
    signUp: 'Create an account',
  },
  hero: {
    eyebrow: 'Founders programme',
    title1: 'From an idea on paper',
    title2: 'to a company that earns',
    lead: 'A task every week, a submission, and a written review from a coach. Know where you stand, what is missing, and what paid off.',
    cta: 'Start the free assessment',
    photoAlt: 'A founder sketching in a notebook at a desk, a laptop beside them showing a rising chart, Cairo through the window in late afternoon light',
  },
  stats: [
    { value: '12', label: 'weeks in a cohort' },
    { value: '3', label: 'roles in the product' },
    { value: '6', label: 'assessment areas' },
    { value: '12', label: 'tasks per student' },
  ],
  assess: {
    eyebrow: 'Free assessment',
    title: 'Three minutes to see where your company stands',
    lead: 'Not a form. Tell us about your business in your own words, upload anything you have (deck, financials, ad screenshots), and the AI builds its questions on what you uploaded and returns a score and three gaps, each backed by your own words.',
    steps: [
      'You write 6-8 lines about your company — no ready-made questions',
      'Questions build on your answers and files, one per screen',
      'The result: a score and three gaps, each with a quote from your words or your file',
    ],
    cta: 'Start the assessment',
    secondary: 'See how it works →',
    preview: {
      ariaLabel: 'Report preview',
      label: 'Preview',
      subject: 'Nawah report · 3 gaps',
      score: '78',
      scoreNote: 'out of 100 · ready for the next stage',
      gaps: ['No clear way to turn an enquiry into a customer', 'Two different prices for the same plan in two of your files', 'No figure for customer acquisition cost'],
      foot: 'Every gap is tied to evidence from your file',
    },
  },
  how: {
    title: 'How it works',
    lead: 'Three steps, each with a written outcome.',
    steps: [
      { n: '01', title: 'Starting assessment', body: 'Ten questions that show where your idea stands, with a score and the first thing to work on.' },
      { n: '02', title: 'Weekly plan', body: 'A task every week with a deadline, stating what is required and how it is graded.' },
      { n: '03', title: 'Written review', body: 'Every submission comes back with a grade and notes, and a weekly session covers where you got stuck.' },
    ],
  },
  band: {
    eyebrow: 'Review',
    title: 'Someone reads your work.',
    lead: 'Not videos you watch alone. A coach reads every submission, quotes your words, and writes what is missing and what paid off, every week and in numbers.',
    photoAlt: 'A coach writing notes in a notebook while a student beside them reads along, Cairo through the window in late afternoon light',
  },
  who: {
    title: 'Who it is for',
    lead: 'For someone making a thing people use, who needs to know where the money comes from.',
    items: [
      { icon: 'code', title: 'Technical builder', body: 'Has code or a prototype and needs to hear what the market says.' },
      { icon: 'flag', title: 'Early founder', body: 'Thinking of building a company and does not want to start wrong.' },
      { icon: 'team', title: 'Small team', body: 'Two or three people splitting the work who need structure and review.' },
    ],
  },
  faq: {
    title: 'Questions',
    lead: 'Questions people ask before signing up.',
    items: [
      { q: 'Do I need a ready idea to start?', a: 'No. The assessment starts from what you have, and if you have no idea yet it shows you where to begin.' },
      { q: 'Is the programme online or in person?', a: 'Fully online: tasks and submissions on the platform, and the weekly session is a call at a fixed time.' },
      { q: 'How much of my time does it take?', a: '6 to 8 hours a week, spread over short tasks.' },
      { q: 'Is the platform working now?', a: 'The platform works end to end: sign-up, accounts, tasks, submissions and grading. The data you see is sample data so you can try it without entering a real company.' },
    ],
  },
  footer: { meta: 'Zero To · Cairo', cta: 'Start the assessment' },
}
export default en
