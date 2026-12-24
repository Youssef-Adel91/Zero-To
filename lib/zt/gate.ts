/**
 * The ten-item gate. Items 1–5 are the five «آخر مرة» conversations, 6–10 are
 * the written questions. Pure rules, no I/O: the same input always gives the
 * same verdicts, and a founder confirms every decision.
 */
import type { Conversation, GateData, GateScore, ItemResult, Verdict } from './types'

/** Arabic-aware cleanup so «هَشتري» and «هشتري» match. */
export const norm = (s: string) =>
  s.toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim()

export const words = (s: string) => norm(s).split(/\s+/).filter(Boolean)
const has = (s: string, list: string[]) => list.some((w) => norm(s).includes(norm(w)))
export const digits = (s: string) => {
  const m = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).match(/\d+/)
  return m ? Number(m[0]) : null
}

/** Intent and opinion: what someone says they would do is not evidence. */
export const INTENT = ['هشتري', 'هيشتري', 'هدفع', 'هيدفع', 'هجرب', 'لو عملت', 'لو في', 'ممكن', 'اكيد هستخدم', 'فكره حلوه', 'فكره جامده', 'محتاجين حاجه زي', 'ابعتلي لما']
export const CLOSE = ['صاحبي', 'صاحبتي', 'اخويا', 'اختي', 'امي', 'ابويا', 'خطيب', 'مراتي', 'جوزي', 'ابن عمي', 'قريبي']
export const PAID = ['دفع', 'دفعت', 'اشتري', 'اشتريت', 'جنيه', 'اشترك', 'عربون', 'حجز', 'اجر', 'بيدفع', 'بتدفع']
export const DID = ['عمل', 'جرب', 'استعمل', 'استخدم', 'بيكتب', 'بتكتب', 'وظف', 'دور', 'رد', 'بيرد', 'سأل', 'نزل', 'بعت', 'غير', 'ساب', 'بيسجل']
export const SOLUTION = ['تطبيق', 'ابلكيشن', 'app', 'موقع', 'منصه', 'سيستم', 'بوت', 'خدمتي', 'منتجي', 'براند']
export const ORG = ['الشركات', 'شركه', 'المؤسسات', 'الحكومه', 'الوزاره', 'الناس', 'العملاء', 'اي حد', 'المستخدمين', 'السوق']

const r = (n: number, label: string, verdict: Verdict, reason: string, fix = ''): ItemResult => ({ n, label, verdict, reason, fix })

export function judgeConversation(c: Conversation | undefined, n: number): ItemResult {
  const label = `محادثة ${n}`
  if (!c || !c.person.trim()) return r(n, label, 'fail', 'المحادثة مش مسجّلة.', 'سجّل محادثة مع حد حصلتله المشكلة.')
  if (has(c.person, CLOSE) || has(c.source, CLOSE)) return r(n, label, 'fail', 'ده حد قريب منك، وكلامه غالباً مجاملة.', 'كلّم حد من بره دايرتك.')
  if (words(c.when).length < 1 || has(c.when, ['لسه', 'ابدا', 'محصلش', 'مش فاكر'])) return r(n, label, 'fail', 'مفيش موقف حصل فعلاً.', 'اسأل: «آخر مرة حصلت امتى؟»')
  if (words(c.quote).length < 3) return r(n, label, 'fail', 'مفيش اقتباس بكلامه.', 'اكتب جملته زي ما قالها.')
  if (has(c.quote, INTENT) && !has(c.action, [...PAID, ...DID])) return r(n, label, 'fail', 'ده رأي أو وعد، مش حاجة حصلت.', 'اسأل عمل إيه آخر مرة، مش هيعمل إيه.')
  if (!has(c.action, [...PAID, ...DID])) return r(n, label, 'borderline', 'الموقف موجود بس مفيش فعل أو دفع واضح.', 'اسأل: «عملت إيه ساعتها؟ دفعت في حاجة؟»')
  if (words(c.source).length < 1) return r(n, label, 'borderline', 'مش مكتوب عرفته منين.', 'اكتب جبته منين.')
  return r(n, label, 'pass', has(c.action, PAID) ? 'موقف حقيقي وفيه دفع.' : 'موقف حقيقي وفيه محاولة حل.')
}

export function judgeGate(d: GateData): GateScore {
  const a = d.answers
  const items: ItemResult[] = [0, 1, 2, 3, 4].map((i) => judgeConversation(d.conversations[i], i + 1))

  const q6 = 'المشكلة في جملة'
  if (words(a.q6).length < 5) items.push(r(6, q6, 'fail', 'الجملة ناقصة.', 'اكتب مين بيحصله إيه.'))
  else if (has(a.q6, SOLUTION)) items.push(r(6, q6, 'fail', 'الجملة فيها الحل بتاعك.', 'شيل التطبيق أو الخدمة واكتب المشكلة بس.'))
  else if ((a.q6.match(/[.!؟]/g)?.length ?? 0) > 1 || words(a.q6).length > 30) items.push(r(6, q6, 'borderline', 'أكتر من جملة أو طويلة.', 'اختصرها لمشكلة واحدة.'))
  else items.push(r(6, q6, 'pass', 'مشكلة واحدة من غير حل.'))

  const channels = [[a.q7a, a.q7aLink], [a.q7b, a.q7bLink]]
  const named = channels.filter(([name]) => name.trim()).length
  const linked = channels.filter(([name, link]) => name.trim() && link.trim()).length
  const q7 = 'قناتين للوصول'
  if (named < 2) items.push(r(7, q7, 'fail', 'محتاج قناتين بالاسم.', 'اكتب مكانين محددين فيهم ٢٠ واحد.'))
  else if (linked < 2 || !a.q7from.trim() || has(a.q7from, ['لا', 'مجبتش', 'ولا حد'])) items.push(r(7, q7, 'borderline', 'لينك ناقص أو مجبتش منهم حد.', 'حط اللينك أو العنوان، وكلّم واحد من هناك.'))
  else items.push(r(7, q7, 'pass', 'قناتين واضحين وجبت منهم.'))

  const q8 = 'شرط الإيقاف'
  const x = digits(a.q8x); const y = digits(a.q8of)
  if (!a.q8did.trim() || (!a.q8x.trim() && !a.q8of.trim())) items.push(r(8, q8, 'fail', 'مفيش شرط إيقاف.', 'اكتب: «هوقّف لو أقل من كذا من كذا عملوا كذا».'))
  else if (x === null || y === null || x > y) items.push(r(8, q8, 'borderline', 'الشرط من غير رقم يتقاس.', 'حط رقمين.'))
  else if (!has(a.q8did, [...PAID, 'التزم', 'تجربه', 'ميعاد', 'جرب'])) items.push(r(8, q8, 'borderline', 'الفعل مش التزام يتقاس.', 'خليه دفع أو ميعاد تجربة.'))
  else items.push(r(8, q8, 'pass', 'شرط برقم وفعل.'))

  const q9 = 'مين هيدفع'
  const row = digits(a.q9row)
  const conv = row ? d.conversations[row - 1] : undefined
  if (!a.q9person.trim()) items.push(r(9, q9, 'fail', 'مفيش شخص.', 'اكتب شخص محدد، مش جهة.'))
  else if (has(a.q9person, ORG)) items.push(r(9, q9, 'fail', 'دي جهة أو فئة واسعة، مش شخص.', 'مين بالظبط اللي هيطلّع الفلوس؟'))
  else if (!conv?.person) items.push(r(9, q9, 'fail', 'مفيش صف في الدفتر بيشبهه.', 'كلّم واحد زيه الأول.'))
  else if (!has(conv.action, PAID)) items.push(r(9, q9, 'borderline', 'اللي بيشبهه مدفعش في حل قبل كده.', 'دوّر على حد دفع.'))
  else items.push(r(9, q9, 'pass', 'شخص محدد وليه صف دفع فيه.'))

  const q10 = 'عايز تطلع بإيه'
  if (!a.q10choice) items.push(r(10, q10, 'fail', 'مخترتش.', 'اختار واحدة.'))
  else if (words(a.q10why).length < 3) items.push(r(10, q10, 'borderline', 'السبب ناقص.', 'اكتب سطر ليه.'))
  else if (a.q10choice === 'funding' || a.q10choice === 'learn') items.push(r(10, q10, 'borderline', 'البرنامج بيطلّع قرار، مش تمويل ولا تعليم برمجة.', 'نتكلم في المكالمة.'))
  else items.push(r(10, q10, 'pass', 'هدفك متوافق مع البرنامج.'))

  const fails = items.filter((i) => i.verdict === 'fail').length
  const borders = items.filter((i) => i.verdict === 'borderline').length
  const outcome = fails > 0 || borders >= 3 ? 'not_yet' : borders > 0 ? 'meeting' : 'enter'
  // Readiness out of 100, for the profile and the founder. The decision comes from the items, not the total.
  const score = items.reduce((s, i) => s + (i.verdict === 'pass' ? 10 : i.verdict === 'borderline' ? 5 : 0), 0)
  return { items, score, outcome }
}

/** One follow-up question while the person is still writing. Never writes the answer for them. */
export function probe(field: string, value: string): string | null {
  if (!value.trim()) return null
  if (field === 'who') return words(value).length < 4 || has(value, ORG) ? 'دي فئة واسعة. فين بالظبط؟ وتعرف منهم مين باسمه؟' : null
  if (field === 'today') return has(value, SOLUTION) ? 'ده الحل بتاعك. هم بيعملوا إيه دلوقتي من غيرك؟' : words(value).length < 3 ? 'احكيلي الخطوات: أول ما الموقف يحصل بيعمل إيه؟' : null
  if (field === 'gap') return words(value).length < 4 ? 'إيه اللي بيخسره بالظبط؟ وقت، فلوس، ولا زبون؟' : null
  if (field === 'q6') return has(value, SOLUTION) ? 'في الجملة كلمة بتوصف الحل. اكتبها كأن فكرتك مش موجودة.' : words(value).length < 5 ? 'مين بالظبط؟ وبيحصله إيه؟' : null
  if (field === 'quote') return has(value, INTENT) ? 'ده كلام عن المستقبل. قالك إيه عن آخر مرة حصلت فعلاً؟' : null
  if (field === 'action') return !has(value, [...PAID, ...DID]) ? 'عمل إيه ساعتها؟ جرّب حاجة أو دفع في حاجة؟' : null
  if (field === 'q8did') return !has(value, [...PAID, 'التزم', 'تجربه', 'ميعاد']) ? 'الإعجاب مش التزام. إيه الفعل اللي ليه تمن؟' : null
  if (field === 'q9person') return has(value, ORG) ? 'الجهة مش بتدفع، شخص فيها هو اللي بيقرر. مين؟' : null
  return null
}
