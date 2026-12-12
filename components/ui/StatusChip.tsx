/** The only status chip in the app. Screens pass a kind and a label. */
export type ChipKind = 'open' | 'back' | 'reviewing' | 'graded' | 'draft' | 'paid' | 'due' | 'overdue'

const TONE: Record<ChipKind, string> = {
  open: 'bg-teal-wash text-teal-deep',
  graded: 'bg-teal-wash text-teal-deep',
  paid: 'bg-teal-wash text-teal-deep',
  back: 'bg-amber-wash text-amber',
  due: 'bg-amber-wash text-amber',
  overdue: 'bg-amber-wash text-amber',
  reviewing: 'bg-chip text-muted',
  draft: 'bg-chip text-muted',
}

export default function StatusChip({ kind, label }: { kind: ChipKind; label: string }) {
  return <span className={`st ${TONE[kind]}`}>{label}</span>
}
