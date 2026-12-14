// Pure helpers for the grading sheet eval (scripts/grading-eval-sheet.mjs):
// reading the CSV Youssef fills in by hand, turning scores into levels, and
// counting agreement. No I/O and no model calls, so the tests run them as is.

export const LEVELS = ['absent', 'weak', 'pass', 'strong']

/** RFC 4180 CSV: quoted fields, doubled quotes, newlines inside quotes, a leading BOM. */
export function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i += 1 }
      else if (ch === '"') quoted = false
      else field += ch
      continue
    }
    if (ch === '"') quoted = true
    else if (ch === ',') { row.push(field); field = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1
      row.push(field); rows.push(row); row = []; field = ''
    } else field += ch
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

export function toCsv(rows) {
  const cell = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'

/**
 * One cell of a grade: a number 0..max, or "-" for "nothing in the
 * submission speaks to this criterion". Blank means not graded yet.
 * Arabic digits and a comma decimal are fine.
 */
export function readGrade(cell, maxScore = 10) {
  const raw = String(cell ?? '').trim()
  if (raw === '') return { state: 'blank' }
  if (['-', '—', '–', 'لا', 'x', 'X'].includes(raw)) return { state: 'absent' }
  const latin = raw.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d))).replace('٫', '.').replace(',', '.')
  const n = Number(latin)
  if (!Number.isFinite(n) || n < 0 || n > maxScore) return { state: 'invalid', raw }
  return { state: 'scored', score: n }
}

/** absent | weak | pass | strong, the same scale as the answer key. */
export function levelOf(result, passAt) {
  if (!result || result.state === 'absent' || result.score == null) return 'absent'
  if (result.score >= 8) return 'strong'
  if (result.score >= passAt) return 'pass'
  return 'weak'
}

export const passes = (level) => level === 'pass' || level === 'strong'

/**
 * Reads the filled sheet. The header row names the criteria by key (the
 * text after the key is a label for the person filling it in). Returns one
 * row per submission with its text and grades, and the problems found.
 */
export function readSheet(rows, criteria) {
  const [header, ...body] = rows
  if (!header) return { rows: [], problems: ['the sheet is empty'] }
  const col = (name) => header.findIndex((h) => h.trim().split(/\s+/)[0] === name)
  const idCol = col('id')
  const textCol = col('text')
  const problems = []
  const cols = criteria.map((c) => ({ c, i: col(c.key) }))
  for (const { c, i } of cols) if (i < 0) problems.push(`the sheet has no column for ${c.key}`)
  const out = []
  for (const r of body) {
    const id = (r[idCol] ?? '').trim()
    if (!id) continue
    const text = (r[textCol] ?? '').trim()
    const grades = {}
    for (const { c, i } of cols) {
      const g = readGrade(i < 0 ? '' : r[i], c.maxScore)
      if (g.state === 'invalid') problems.push(`${id}: "${g.raw}" in ${c.key} is not a grade (0-${c.maxScore} or -)`)
      grades[c.key] = g
    }
    out.push({ id, text, grades, real: !/^S\d+$/.test(id) })
  }
  return { rows: out, problems }
}

/** A row is graded when every criterion has a number or "-". */
export function isGraded(row) {
  return Object.values(row.grades).every((g) => g.state === 'scored' || g.state === 'absent')
}

function blankStats() {
  return { n: 0, level: 0, passFail: 0, evidence: 0, bothScored: 0, exact: 0, within1: 0, absError: 0, aOnly: 0, bOnly: 0 }
}

/**
 * Agreement between two graders on the same criteria. Each side gives per
 * criterion either a level only (the answer key) or a score (a person, the
 * model). Counts: same level, same pass/fail, same evidence/no-evidence, and
 * for rows both scored, exact and within-1 agreement and mean error.
 * aOnly: a scored where b found no evidence; bOnly the other way round.
 */
export function agreement(pairs, criteria) {
  const stats = Object.fromEntries(criteria.map((c) => [c.key, blankStats()]))
  for (const { a, b } of pairs) {
    for (const c of criteria) {
      const x = a[c.key]
      const y = b[c.key]
      if (!x || !y) continue
      const s = stats[c.key]
      s.n += 1
      const lx = x.level ?? levelOf(x, c.passAt)
      const ly = y.level ?? levelOf(y, c.passAt)
      if (lx === ly) s.level += 1
      if (passes(lx) === passes(ly)) s.passFail += 1
      if ((lx === 'absent') === (ly === 'absent')) s.evidence += 1
      if (lx !== 'absent' && ly === 'absent') s.aOnly += 1
      if (lx === 'absent' && ly !== 'absent') s.bOnly += 1
      if (x.score != null && y.score != null && x.state !== 'absent' && y.state !== 'absent') {
        s.bothScored += 1
        const d = Math.abs(x.score - y.score)
        s.absError += d
        if (d < 0.5) s.exact += 1
        if (d <= 1) s.within1 += 1
      }
    }
  }
  return stats
}

const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '-')

/** One table, one line per criterion. aName and bName say who each side is. */
export function formatAgreement(stats, criteria, aName, bName, withScores) {
  const head = ['criterion', 'n', 'same level', 'pass/fail', 'evidence yes/no', `${aName} only scored`, `${bName} only scored`]
  if (withScores) head.push('both scored', 'exact', 'within 1', 'MAE')
  const lines = [head.join('\t')]
  for (const c of criteria) {
    const s = stats[c.key]
    const line = [`${c.key} (${c.label})`, s.n, pct(s.level, s.n), pct(s.passFail, s.n), pct(s.evidence, s.n), s.aOnly, s.bOnly]
    if (withScores) line.push(s.bothScored, pct(s.exact, s.bothScored), pct(s.within1, s.bothScored), s.bothScored ? (s.absError / s.bothScored).toFixed(2) : '-')
    lines.push(line.join('\t'))
  }
  return lines.join('\n')
}

/** The model's run, as grades on the same scale. An unverified quote from a file counts as no evidence. */
export function modelGrades(run) {
  const out = {}
  for (const c of run.criteria) {
    out[c.key] = c.status === 'scored' && c.score != null && c.evidenceSource !== 'file' ? { state: 'scored', score: c.score } : { state: 'absent' }
  }
  return out
}
