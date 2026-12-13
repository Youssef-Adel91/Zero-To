import Icon from '@/components/icons'

/**
 * Submit button for a funnel form. It lives in the frame footer while the form
 * itself sits in the body, so it points at the form by id.
 */
export default function Submit({
  label,
  form,
  icon = false,
  ghost = false,
  disabled = false,
}: {
  label: string
  form: string
  icon?: boolean
  ghost?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="submit"
      form={form}
      disabled={disabled}
      className={'btn h-[42px] px-[22px] text-[13px]' + (ghost ? ' btn-ghost' : '') + (disabled ? ' opacity-45' : '')}
    >
      {label}
      {icon ? <Icon name="arrow" size={14} className="rotate-180" /> : null}
    </button>
  )
}
