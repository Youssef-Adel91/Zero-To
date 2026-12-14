import type { AdminCohortRow, AdminOverviewView, AssessmentView, CohortView, GradeView, HomeView, PaymentsView, SessionsView, SubmissionRowView, SubmissionsView, TaskListItemView, TasksView, TrainerQueueView } from '@/lib/types'
import { daysUntil, mean } from '@/lib/format'
import type { Submission, Task } from '@/lib/types'
import * as studentDb from './student'
import * as trainerDb from './trainer'
import * as adminDb from './admin'




const findById = <T extends { id: string }>(list: T[], id: string): T | undefined => list.find((item) => item.id === id)

function latestSubmissionAt(): string | null {
  return studentDb.submissions.reduce<string | null>((latest, submission) => {
    if (!submission.submittedAt) return latest
    return !latest || new Date(submission.submittedAt) > new Date(latest) ? submission.submittedAt : latest
  }, null)
}

export function studentHome(now: Date = new Date()): HomeView {
  const { student, cohorts, tracks, axes, tasks, sessions, reviews, trainers, submissions } = {
    ...studentDb,
    trainers: trainerDb.trainers,
  }
  const cohort = findById(cohorts, student.cohortId)
  if (!cohort) throw new Error(`cohort ${student.cohortId} not found`)
  const track = findById(tracks, student.trackId)
  const courseAxes = axes.filter((axis) => axis.cohortId === cohort.id)
  const graded = tasks.filter((task) => task.state === 'graded')
  const current =
    tasks.find((task) => task.state === 'open' && task.isCurrent) ?? tasks.find((task) => task.state === 'open')
  const upcoming = sessions
    .filter((session) => new Date(session.startsAt) > now)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0]
  const sortedReviews = [...reviews].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
  const latestReview = sortedReviews[0]
  const previousReview = sortedReviews[1]
  const currentScore = mean(courseAxes.map((axis) => axis.score))
  const doneSteps = current?.steps?.filter((step) => step.state === 'done').length ?? 0
  const totalSteps = current?.steps?.length ?? 0

  return {
    studentName: student.name,
    trackName: track?.name ?? '',
    week: cohort.currentWeek,
    weeks: cohort.weeks,
    axisName: current?.axisName ?? '',
    lastSubmissionAt: latestSubmissionAt(),
    delta: latestReview && previousReview ? currentScore - previousReview.score : 0,
    score: currentScore,
    tasksDone: graded.length,
    tasksTotal: cohort.totalTasks,
    nextSession: upcoming
      ? {
          id: upcoming.id,
          startsAt: upcoming.startsAt,
          minutes: upcoming.minutes,
          coach: findById(trainers, upcoming.trainerId)?.shortName ?? '',
          title: upcoming.title,
        }
      : null,
    currentTask: current
      ? {
          id: current.id,
          week: current.week,
          title: current.title,
          brief: current.brief ?? '',
          dueDays: current.dueAt ? daysUntil(current.dueAt, now) : 0,
          submissionsCount: submissions.filter((submission) => submission.taskId === current.id).length,
          gradedByTrainer: Boolean(current.gradedByTrainer),
          progressPct: totalSteps ? (doneSteps / totalSteps) * 100 : 0,
          steps: (current.steps ?? []).map((step) => ({
            id: step.id,
            text: step.text,
            done: step.state === 'done',
            completedAt: step.completedAt,
            progress: step.progress,
          })),
        }
      : null,
    timeline: {
      weeks: cohort.weeks,
      currentWeek: cohort.currentWeek,
      axisName: current?.axisName ?? '',
      axisCount: cohort.axisCount,
    },
    review: latestReview
      ? {
          id: latestReview.id,
          at: latestReview.at,
          score: latestReview.score,
          quote: latestReview.quote,
          points: latestReview.points.length,
          note: `${latestReview.quote.before} ${latestReview.quote.mark}${latestReview.quote.after}`.trim() || null,
          coachName: findById(trainers, latestReview.trainerId)?.name ?? '',
          coachRole: findById(trainers, latestReview.trainerId)?.title ?? '',
        }
      : null,
    axes: courseAxes.map((axis) => ({ id: axis.id, name: axis.name, score: axis.score })),
  }
}




function toListItem(task: Task, now: Date): TaskListItemView {
  const draft = studentDb.submissions.find((submission) => submission.taskId === task.id && submission.state === 'draft')
  return {
    id: task.id,
    title: task.title,
    state: task.state,
    dueDays: task.dueAt ? daysUntil(task.dueAt, now) : null,
    hasDraft: Boolean(draft),
    started: Boolean(task.isCurrent || task.steps?.some((step) => step.state === 'done')),
    returnedAt: task.returnedAt ?? null,
    submittedAt: task.submittedAt ?? null,
    score: task.score ?? null,
    note: task.note ?? null,
    isActive: Boolean(task.isCurrent),
  }
}

export function tasksView(now: Date = new Date()): TasksView {
  const list = studentDb.tasks.map((task) => toListItem(task, now))
  const open = list.filter((task) => task.state === 'open')
  const late = open.filter((task) => (task.dueDays ?? 0) < 0)
  const back = list.filter((task) => task.state === 'back')
  const reviewing = list.filter((task) => task.state === 'reviewing')
  const current = studentDb.tasks.find((task) => task.isCurrent) ?? studentDb.tasks[0]

  return {
    counts: {
      open: open.length,
      late: late.length,
      back: back.length,
      reviewing: reviewing.length,
      graded: list.filter((task) => task.state === 'graded').length,
    },
    groups: [
      { key: 'open', items: open },
      { key: 'back', items: back },
      { key: 'reviewing', items: reviewing },
    ],
    detail: current
      ? {
          id: current.id,
          week: current.week,
          axisName: current.axisName ?? '',
          title: current.title,
          dueDays: current.dueAt ? daysUntil(current.dueAt, now) : 0,
          brief: current.brief ?? '',
          versions: studentDb.submissions
            .filter((submission) => submission.taskId === current.id)
            .sort((a, b) => b.version - a.version)
            .map((submission) => ({
              id: submission.id,
              version: submission.version,
              state: submission.state,
              savedAt: submission.savedAt ?? null,
              submittedAt: submission.submittedAt ?? null,
              score: submission.score ?? null,
              note: submission.note ?? null,
              missing: submission.missing ?? null,
            })),
        }
      : null,
  }
}


export function trainerQueue(now: Date = new Date()): TrainerQueueView {
  return {
    trainerId: trainerDb.currentTrainer.id,
    items: trainerDb.queue
      .slice()
      .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
      .map((item) => ({
        id: item.id,
        submissionId: item.submissionId,
        studentName: item.studentName,
        taskTitle: item.taskTitle,
        version: item.version,
        summary: item.summary,
        lateDays: item.lateDays,
        submittedAt: item.submittedAt,
        waitingHours: Math.max(0, Math.round((now.getTime() - new Date(item.submittedAt).getTime()) / 3_600_000)),
      })),
  }
}


export function adminOverview(cohortId?: string): AdminOverviewView {
  const scoped = cohortId ? adminDb.invoices.filter((invoice) => invoice.cohortId === cohortId) : adminDb.invoices
  const paid = scoped.filter((invoice) => invoice.state === 'paid')
  const unpaid = scoped.filter((invoice) => invoice.state !== 'paid')
  return {
    cohorts: adminDb.adminCohorts.map((cohort) => ({
      id: cohort.id,
      name: cohort.name,
      students: adminDb.invoices.filter((invoice) => invoice.cohortId === cohort.id).length,
      week: cohort.currentWeek,
      weeks: cohort.weeks,
    })),
    invoices: scoped.map((invoice) => ({
      id: invoice.id,
      amount: invoice.amount,
      currency: invoice.currency,
      state: invoice.state,
      issuedAt: invoice.issuedAt,
    })),
    collected: paid.reduce((sum, invoice) => sum + invoice.amount, 0),
    outstanding: unpaid.reduce((sum, invoice) => sum + invoice.amount, 0),
    students: adminDb.adminStudents,
    lateSubmissions: adminDb.adminLate,
    duePayments: {
      count: unpaid.length,
      amount: unpaid.reduce((sum, invoice) => sum + invoice.amount, 0),
      currency: unpaid[0]?.currency ?? 'EGP',
    },
    actions: adminDb.adminActions,
  }
}



export function sessionsView(now: Date = new Date()): SessionsView {
  const coachOf = (trainerId: string) => trainerDb.trainers.find((trainer) => trainer.id === trainerId)
  const sorted = [...studentDb.sessions].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
  const next = sorted.find((session) => new Date(session.startsAt) > now)
  return {
    upcoming: next
      ? {
          id: next.id,
          startsAt: next.startsAt,
          minutes: next.minutes,
          coach: coachOf(next.trainerId)?.name ?? '',
          title: next.title,
          agenda: next.agenda ?? [],
          prepTask: next.taskId ? studentDb.tasks.find((task) => task.id === next.taskId)?.title ?? null : null,
          joinUrl: null,
        }
      : null,
    past: sorted
      .filter((session) => new Date(session.startsAt) <= now)
      .reverse()
      .map((session) => ({
        id: session.id,
        startsAt: session.startsAt,
        title: session.title,
        coach: coachOf(session.trainerId)?.shortName ?? '',
        minutes: session.minutes,
        hasNotes: Boolean(session.hasNotes),
        hasRecording: Boolean(session.hasRecording),
        score: session.score ?? null,
      })),
  }
}



export function submissionsView(): SubmissionsView {
  const sorted = [...studentDb.submissions].sort((a, b) => {
    const time = (row: Submission) => new Date(row.submittedAt ?? row.savedAt ?? 0).getTime()
    return time(b) - time(a)
  })
  const byTask = new Map<string, SubmissionRowView[]>()
  for (const submission of sorted) {
    const rows = byTask.get(submission.taskId) ?? []
    rows.push({
      id: submission.id,
      version: submission.version,
      state: submission.state,
      summary: submission.summary ?? '',
      at: submission.submittedAt ?? submission.savedAt ?? null,
      score: submission.score ?? null,
      hasNotes: submission.state === 'returned' || submission.state === 'graded',
    })
    byTask.set(submission.taskId, rows)
  }
  return {
    counts: {
      all: sorted.length,
      reviewing: sorted.filter((row) => row.state === 'reviewing').length,
      returned: sorted.filter((row) => row.state === 'returned').length,
      graded: sorted.filter((row) => row.state === 'graded').length,
    },
    groups: [...byTask.entries()].map(([taskId, rows]) => {
      const task = studentDb.tasks.find((item) => item.id === taskId)
      return { taskId, taskTitle: task?.title ?? '', dueAt: task?.dueAt ?? null, rows }
    }),
  }
}


export function assessmentView(): AssessmentView {
  const { assessment } = studentDb
  return {
    score: assessment.score,
    outOf: assessment.outOf,
    firstWeek: { tasks: firstWeekTaskCount(), dueAt: nextDueAt() },
    question: {
      id: assessment.question.id,
      index: assessment.question.index,
      count: assessment.questionCount,
      axis: assessment.question.axis,
      text: assessment.question.text,
      options: assessment.question.options.map((option) => ({
        id: option.id,
        text: option.text,
        selected: Boolean(option.selected),
      })),
      secondsLeft: assessment.question.secondsLeft,
      progressPct: Math.round((assessment.question.index / assessment.questionCount) * 100),
    },
    axes: assessment.axes.map((axis) => ({
      id: axis.id,
      name: axis.name,
      score: axis.score,
      note: axis.note,
      band: axis.band,
    })),
  }
}

/** Next due date still ahead of us, used by the result screen CTA. */
export function nextDueAt(now: Date = new Date()): string {
  const dated = studentDb.tasks
    .filter((task) => task.dueAt)
    .sort((a, b) => new Date(a.dueAt as string).getTime() - new Date(b.dueAt as string).getTime())
  const ahead = dated.find((task) => new Date(task.dueAt as string) > now)
  return (ahead ?? dated[0])?.dueAt ?? now.toISOString()
}

export function firstWeekTaskCount(): number {
  const firstWeek = Math.min(...studentDb.tasks.map((task) => task.week))
  return studentDb.tasks.filter((task) => task.week === firstWeek).length
}

export function gradeView(submissionId: string): GradeView {
  return { ...trainerDb.gradeDraft, submissionId }
}

export function cohortView(cohortId: string): CohortView {
  const cohort = trainerDb.trainerCohorts.find((item) => item.id === cohortId) ?? trainerDb.trainerCohorts[0]
  const students = trainerDb.cohortStudents
  const trackNames = [...new Set(students.map((student) => student.trackName))]
  return {
    cohortName: cohort.name,
    students,
    tracks: trackNames.map((name) => ({ name, count: students.filter((student) => student.trackName === name).length })),
    needsAttention: students.filter((student) => student.lateDays > 0).length,
  }
}

export function paymentsView(now: Date = new Date()): PaymentsView {
  const rows = adminDb.invoices.map((invoice) => ({
    id: invoice.id,
    invoiceNo: invoice.invoiceNo ?? invoice.id,
    period: invoice.period ?? '',
    studentName: adminDb.paymentStudents[invoice.studentId] ?? invoice.studentId,
    cohortName: adminDb.adminCohorts.find((cohort) => cohort.id === invoice.cohortId)?.name ?? '',
    amount: invoice.amount,
    currency: invoice.currency,
    state: invoice.state as 'paid' | 'due' | 'overdue',
    issuedAt: invoice.issuedAt,
    dueAt: invoice.dueAt ?? invoice.issuedAt,
    paidAt: invoice.paidAt ?? null,
    daysOverdue: invoice.state === 'overdue' && invoice.dueAt ? Math.max(0, -daysUntil(invoice.dueAt, now)) : 0,
  }))
  const unpaid = rows.filter((row) => row.state !== 'paid')
  return {
    rows,
    collected: rows.filter((row) => row.state === 'paid').reduce((sum, row) => sum + row.amount, 0),
    outstanding: unpaid.reduce((sum, row) => sum + row.amount, 0),
    currency: rows[0]?.currency ?? 'EGP',
  }
}

export function adminCohortsView(): AdminCohortRow[] {
  return adminDb.adminCohortMeta.map((meta) => {
    const cohort = adminDb.adminCohorts.find((item) => item.id === meta.id)
    const scoped = adminDb.invoices.filter((invoice) => invoice.cohortId === meta.id)
    return {
      id: meta.id,
      name: meta.name,
      startsOn: meta.startsOn,
      endsOn: meta.endsOn,
      status: meta.status,
      week: cohort?.currentWeek ?? 0,
      weeks: cohort?.weeks ?? 12,
      seats: meta.seats,
      seatsTotal: meta.seatsTotal,
      needsAttention: meta.needsAttention,
      collected: scoped.filter((invoice) => invoice.state === 'paid').reduce((sum, invoice) => sum + invoice.amount, 0),
      outstanding: scoped.filter((invoice) => invoice.state !== 'paid').reduce((sum, invoice) => sum + invoice.amount, 0),
      currency: scoped[0]?.currency ?? 'EGP',
    }
  })
}
