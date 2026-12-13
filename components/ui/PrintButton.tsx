'use client'

/** Opens the browser's print dialog, where the page can be saved as a PDF. */
export default function PrintButton({ label, className }: { label: string; className: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`${className} print:hidden`}>
      {label}
    </button>
  )
}
