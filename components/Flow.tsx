import { Mark } from '@/components/icons'

/** Top-bar-only layout used by the assessment and result screens. */
export default function Flow({ mid, quit, children }: { mid: string; quit: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <div className="h-topbar flex-none flex items-center gap-3 px-9 border-b border-line bg-surface">
        <Mark size={24} />
        <div className="font-bold text-14.5 tracking-neg-0.3" dir="ltr">Zero To</div>
        <div className="text-11.5 text-muted ms-2">{mid}</div>
        <div className="ms-auto text-11.5 text-muted border border-line rounded-8 px-2.75 py-1.5">{quit}</div>
      </div>
      <div className="flex-1 flex justify-center px-9 py-11">{children}</div>
    </div>
  )
}
