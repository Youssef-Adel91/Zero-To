import type { Task } from '@/lib/zt/program'

/** The task's inputs. Tables get two empty rows past what's filled; saving adds more. */
export default function TaskFields({ task, content, readOnly }: { task: Task; content: Record<string, unknown>; readOnly: boolean }) {
  return (
    <>
      {task.fields.map((f) => {
        if (f.kind === 'rows') {
          const rows = (content[f.key] as string[][] | undefined) ?? []
          const count = readOnly ? rows.length : Math.min(80, Math.max(Math.min(f.min ?? 3, 5), rows.length + 2))
          return (
            <fieldset key={f.key} className="stack gap-s">
              <legend>{f.label} <span className="hint">({rows.length} من {f.min})</span></legend>
              {Array.from({ length: count }, (_, i) => (
                <div key={i} className="rowset">
                  {f.columns!.map((col, c) => (
                    <label key={col} className="small">{col}
                      <input name={`r.${f.key}.${i}.${c}`} defaultValue={rows[i]?.[c] ?? ''} readOnly={readOnly} aria-label={`${col} صف ${i + 1}`} />
                    </label>
                  ))}
                </div>
              ))}
            </fieldset>
          )
        }
        const value = String(content[f.key] ?? '')
        return (
          <label key={f.key}>{f.label}
            {f.hint ? <span className="hint">{f.hint}</span> : null}
            {f.kind === 'select' ? (
              <select name={`f.${f.key}`} defaultValue={value} disabled={readOnly}><option value="">اختار</option>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
            ) : f.kind === 'long' ? <textarea name={`f.${f.key}`} defaultValue={value} readOnly={readOnly} /> : <input name={`f.${f.key}`} defaultValue={value} readOnly={readOnly} />}
          </label>
        )
      })}
    </>
  )
}
