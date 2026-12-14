/**
 * Development mock for the student assistant's conversation. Each client gets
 * its own store, keyed by client id, so one client's messages and traces never
 * show up in another's. With no auth yet, the mock always acts as one client.
 *
 * The replies are canned: no model is called. lib/ai/policy.ts decides what
 * kind of reply a question gets, and every reply adds its steps and cost to the
 * trace. When the next reply would pass the cap, the conversation stops.
 */
import type { AiAskInput, AiAssistantView, AiMessageView, AiTraceStep } from '@/lib/types'
import { decideAsk, type AskDecision } from '@/lib/ai/policy'
import type { FeedbackRun } from '@/lib/grading/core'
import { ApiError } from '../client'
import { aiStudent, trace } from './ai'

const MOCK_CLIENT = 'client_mock_student'
const CAP_USD = 0.05
const REPLY_COST_USD = 0.006

const REPLIES: Record<AskDecision, string> = {
  explain:
    'خلّينا نمشيها خطوة خطوة. ارجع لجملة المشكلة اللي كتبتها واسأل نفسك: مين بالظبط اللي بيخسر، وبيخسر إيه؟ اكتب إجابتك وأنا أقولك هي محددة كفاية ولا لأ.',
  no_write:
    'مش هكتبها مكانك، لأن التسليم بيتقيّم على تفكيرك إنت. بس أقدر أوصّلك: ابدأ بنوع العميل، وبعدين حجمه، وبعدين مين اللي بياخد القرار. اكتب أول جزء وأنا أراجعه معاك.',
  handoff:
    'مش متأكد. معنديش بيانات أقدر أجاوب منها على ده، ومش هخمّن رقم أو اسم أو ميعاد. بعت سؤالك للمرشدة وهترد عليك هنا.',
}

interface Conversation {
  view: AiAssistantView
  steps: AiTraceStep[]
  counter: number
}

const store = new Map<string, Map<string, Conversation>>()

function seedSteps(): AiTraceStep[] {
  // The three assistant replies already in the seed, each with its own steps.
  return [
    { id: 't_1', kind: 'tool', name: 'read_task', ms: 60, costUsd: 0 },
    { id: 't_2', kind: 'model', name: 'reply', ms: 1400, costUsd: REPLY_COST_USD },
    { id: 't_3', kind: 'model', name: 'reply', ms: 1300, costUsd: REPLY_COST_USD },
    { id: 't_4', kind: 'tool', name: 'read_draft', ms: 80, costUsd: 0 },
    { id: 't_5', kind: 'model', name: 'reply', ms: 1600, costUsd: REPLY_COST_USD },
  ]
}

function clientStore(clientId: string): Map<string, Conversation> {
  let conversations = store.get(clientId)
  if (!conversations) {
    const id = `conv_${clientId}_task_segment`
    const steps = seedSteps()
    const view: AiAssistantView = {
      ...aiStudent.assistant,
      conversationId: id,
      messages: [...aiStudent.assistant.messages],
      trace: trace(id, steps, CAP_USD),
    }
    conversations = new Map([[id, { view, steps, counter: steps.length }]])
    store.set(clientId, conversations)
  }
  return conversations
}

export function getAssistant(clientId = MOCK_CLIENT): AiAssistantView {
  const [first] = Array.from(clientStore(clientId).values())
  return first.view
}

export function askAssistant(input: AiAskInput, clientId = MOCK_CLIENT): AiAssistantView {
  const text = input.text.trim()
  if (!text) throw new ApiError(422, 'اكتب سؤالك الأول.', 'empty_message')
  const conversation = clientStore(clientId).get(input.conversationId)
  if (!conversation) throw new ApiError(404, 'المحادثة دي مش موجودة.', 'unknown_conversation')
  if (conversation.view.state === 'capped') {
    throw new ApiError(409, 'المحادثة دي وصلت لحدها. ابدأ محادثة جديدة أو اسأل المرشدة.', 'conversation_capped')
  }

  const decision = decideAsk(text)
  const step = (kind: AiTraceStep['kind'], name: string, ms: number, costUsd: number): AiTraceStep => {
    conversation.counter += 1
    return { id: `t_${conversation.counter}`, kind, name, ms, costUsd }
  }
  conversation.steps.push(step('tool', 'read_task', 60, 0))
  if (decision === 'handoff') conversation.steps.push(step('tool', 'notify_coach', 90, 0))
  conversation.steps.push(step('model', 'reply', 1500, REPLY_COST_USD))

  const ask: AiMessageView = { id: `m_${conversation.counter}_me`, from: 'me', text }
  const reply: AiMessageView = { id: `m_${conversation.counter}_ai`, from: 'assistant', text: REPLIES[decision], handoff: decision === 'handoff' || undefined }
  const nextTrace = trace(conversation.view.conversationId, [...conversation.steps], CAP_USD)
  conversation.view = {
    ...conversation.view,
    messages: [...conversation.view.messages, ask, reply],
    trace: nextTrace,
    state: nextTrace.costUsd + REPLY_COST_USD > CAP_USD + 1e-9 ? 'capped' : 'open',
  }
  return conversation.view
}

/** Mirrors public.me_save_feedback_run: the feedback is posted as an assistant message, with no grade in it. */
export function addFeedback(conversationId: string, run: FeedbackRun, clientId = MOCK_CLIENT): AiAssistantView {
  const conversation = clientStore(clientId).get(conversationId)
  if (!conversation) throw new ApiError(404, 'المحادثة دي مش موجودة.', 'unknown_conversation')
  if (run.referenceId !== null) throw new ApiError(422, 'بيانات التشغيل مش مظبوطة.', 'invalid_run')
  const text = run.status === 'ok'
    ? 'راجعت آخر نسخة من مسودتك على معايير التقييم. ده مش تقييم نهائي، المرشد هو اللي بيقيّم.\n\n' +
      run.criteria.map((c) => {
        if (c.status === 'insufficient_evidence') return `• ${c.label}: مش لاقي دليل عليه في مسودتك. ${c.reason}`
        return `• ${c.label}: ${c.passed ? 'كويس.' : 'محتاج شغل.'} ${c.reason}`
      }).join('\n')
    : 'ما قدرتش أراجع مسودتك المرة دي. جرّب تاني بعد شوية، أو اسأل المرشد.'
  const step = (kind: AiTraceStep['kind'], name: string, ms: number, costUsd: number): AiTraceStep => {
    conversation.counter += 1
    return { id: `t_${conversation.counter}`, kind, name, ms, costUsd }
  }
  conversation.steps.push(step('tool', 'read_draft', 60, 0))
  conversation.steps.push(step('model', 'grade_feedback', run.latencyMs ?? 0, run.costUsd ?? 0))
  const ask: AiMessageView = { id: `m_${conversation.counter}_me`, from: 'me', text: 'راجع مسودتي على معايير التقييم' }
  const reply: AiMessageView = { id: `m_${conversation.counter}_ai`, from: 'assistant', text }
  conversation.view = {
    ...conversation.view,
    messages: [...conversation.view.messages, ask, reply],
    trace: trace(conversation.view.conversationId, [...conversation.steps], CAP_USD),
  }
  return conversation.view
}
