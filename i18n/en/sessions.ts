import type { SessionsDict } from '@/i18n/ar/sessions'

const en: SessionsDict = {
  title: 'Sessions',
  sub: 'One session coming up, and {past} past sessions with notes kept.',
  subNone: 'No session coming up, {past} past sessions with notes kept.',
  none: 'No session booked yet',
  upcoming: {
    who: '{coach} · {clock} · {minutes} min · online',
    join: 'Join the session', noLink: 'The session link shows here before it starts', cal: 'Add to calendar', prep: 'Prepare {task} first',
  },
  pastTitle: 'Past sessions',
  pastMeta: '{coach} · {minutes} min',
  link: { notes: 'Notes', recording: 'Recording', none: '—' },
}
export default en
