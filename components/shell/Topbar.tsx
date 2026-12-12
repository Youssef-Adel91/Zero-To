import Icon from '@/components/icons'
import ThemeToggle from '@/components/ThemeToggle'
import { shell } from '@/lib/i18n'

export default function Topbar({ crumb }: { crumb: string }) {
  return (
    <div className="h-topbar shrink-0 flex items-center gap-4 px-content border-b border-line bg-surface/60">
      <div className="text-[12.5px] text-muted">{crumb}</div>
      <div className="ms-auto w-[260px] h-9 border border-line rounded-[10px] bg-surface flex items-center gap-2 px-3 text-faint text-[12.5px]">
        <Icon name="search" size={15} />
        {shell.search}
      </div>
      <ThemeToggle />
      <div className="relative w-9 h-9 border border-line rounded-[10px] bg-surface flex items-center justify-center text-muted">
        <span className="absolute top-2 start-[9px] w-[6px] h-[6px] rounded-full bg-teal" />
        <Icon name="bell" size={17} />
      </div>
    </div>
  )
}
