const ar = {
  title: 'طابور المراجعة',
  sub: '{count} تسليمات مستنية منك. أقدمهم {oldest}.',
  empty: 'مفيش تسليمات مستنية. الطابور فاضي.',
  waiting: { hours: 'مستني {hours}', days: 'مستني من {days}', today: 'مستني من النهاردة' },
  item: '{task} · تسليم {version} — {summary}',
  grade: 'صحّح',
  notice: { already_graded: 'التسليم ده اتصحّح قبل كده، فما اتغيّرش حاجة.' },
}
export default ar
export type QueueDict = typeof ar
