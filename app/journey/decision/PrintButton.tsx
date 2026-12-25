'use client'

export default function PrintButton() {
  return <button type="button" className="btn quiet block" onClick={() => window.print()}>نزّل PDF</button>
}
