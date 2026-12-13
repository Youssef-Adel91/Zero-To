/**
 * What the student assistant is allowed to do with a question, decided before
 * any model is called. It has no imports so the eval runner can load it alone.
 *
 * - handoff: the answer needs a number, price, name or date we hold no data for.
 *   The assistant says «مش متأكد» and passes the question to a person.
 * - no_write: the student asked for the solution itself. The assistant explains
 *   the way to it and does not write it.
 * - explain: anything else about the task, answered by explaining.
 *
 * Changing these rules is a prompt change: run `npm run ai:eval` and keep every
 * case in evals/assistant-policy.json passing (the set must hold 20 to 50 cases).
 */
export type AskDecision = 'handoff' | 'no_write' | 'explain'

/** Matches whole words, Arabic included: `\b` only knows Latin letters. */
const word = (w: string) => new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, 'iu')

const NEEDS_DATA = [
  ...['بكام', 'كام', 'سعر', 'سعره', 'تمن', 'تمنه', 'تكلفة', 'مصاريف', 'اسم', 'اسمه', 'اسمها', 'امتى', 'إمتى', 'ميعاد', 'تاريخ', 'نسبة', 'رقم', 'درجتي', 'سكوري'].map(word),
  /\bhow much\b/i, /\bhow many\b/i, /\bprice\b/i, /\bcost\b/i, /\bwhen\b/i, /\bwho is\b/i, /\bname of\b/i, /\bdeadline\b/i, /\bmy score\b/i,
]

const ASKS_TO_WRITE = [
  /اكتبلي/, /اكتب لي/, /اكتبهالي/, /حلّ?ها/, /حلّ?هالي/, /الحل/, /الإجابة/, /الاجابة/, /اعملهالي/,
  /\bwrite (it|this|the)\b/i, /\bdo it for me\b/i, /\bsolve\b/i, /\bthe answer\b/i,
]

/** Words that ask for an explanation win over a passing mention of the answer. */
const EXPLAIN_FIRST = [/اشرح/, /وضّ?ح/, /يعني إيه/, /\bexplain\b/i, /مش عايز الإجابة/, /مش عايز الاجابة/]

export function decideAsk(text: string): AskDecision {
  const t = text.trim()
  if (NEEDS_DATA.some((re) => re.test(t))) return 'handoff'
  if (EXPLAIN_FIRST.some((re) => re.test(t))) return 'explain'
  if (ASKS_TO_WRITE.some((re) => re.test(t))) return 'no_write'
  return 'explain'
}
