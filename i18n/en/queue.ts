import type { QueueDict } from '@/i18n/ar/queue'

const en: QueueDict = {
  title: 'Review queue',
  sub: '{count} submissions waiting on you. Oldest {oldest}.',
  empty: 'Nothing waiting. The queue is clear.',
  waiting: { hours: 'waiting {hours}', days: 'waiting {days}', today: 'waiting since today' },
  item: '{task} · submission {version} — {summary}',
  notice: { already_graded: 'That submission was already graded, so nothing changed.' },
  grade: 'Grade',
}
export default en
