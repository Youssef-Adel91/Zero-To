const ar = {
  title: 'طابور المراجعة',
  sub: '{count} تسليمات مستنية منك. أقدمهم {oldest}.',
  empty: 'مفيش تسليمات مستنية. الطابور فاضي.',
  waiting: { hours: 'مستني {hours}', days: 'مستني من {days}', today: 'مستني من النهاردة' },
  item: '{task} · تسليم {version} — {summary}',
  grade: 'صحّح',
}
export default ar
export type QueueDict = typeof ar
