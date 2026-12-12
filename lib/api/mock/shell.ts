import { initials } from '@/lib/format'
import type { Role } from '@/lib/nav'
import { cohorts, student, tracks } from './student'
import { currentTrainer, queue, todayReviews } from './trainer'
import { adminCohorts, currentAdmin, todayOps } from './admin'

/** Identity and meter shown in the sidebar, per role. Labels live in i18n. */
export interface ShellViewer {
  badgeAv: string
  badgeTitle: string
  badgeTrack: string
  badgeWeek: number
  meter: { done: number; total: number; weeksLeft: number; endsOn: string; lateStudents: number; oldestWait: string }
  user: { av: string; name: string }
}

export function shellViewer(role: Role): ShellViewer {
  if (role === 'trainer') {
    const cohort = cohorts[0]
    return {
      badgeAv: currentTrainer.badgeShort,
      badgeTitle: currentTrainer.name,
      badgeTrack: currentTrainer.title,
      badgeWeek: cohort.currentWeek,
      meter: {
        done: todayReviews.done,
        total: todayReviews.total,
        weeksLeft: 0,
        endsOn: cohort.startsOn,
        lateStudents: queue.filter((item) => item.lateDays > 0).length,
        oldestWait: queue[0]?.submittedAt ?? cohort.startsOn,
      },
      user: { av: initials(currentTrainer.name), name: currentTrainer.name },
    }
  }
  if (role === 'admin') {
    const cohort = adminCohorts[0]
    return {
      badgeAv: currentAdmin.badgeShort,
      badgeTitle: currentAdmin.name,
      badgeTrack: currentAdmin.title,
      badgeWeek: cohort.currentWeek,
      meter: {
        done: todayOps.done,
        total: todayOps.total,
        weeksLeft: cohort.weeks - cohort.currentWeek,
        endsOn: cohort.endsOn,
        lateStudents: todayOps.lateStudents,
        oldestWait: cohort.startsOn,
      },
      user: { av: initials(currentAdmin.name), name: currentAdmin.name },
    }
  }
  const cohort = cohorts[0]
  return {
    badgeAv: cohort.badgeShort,
    badgeTitle: cohort.name,
    badgeTrack: tracks[0].name,
    badgeWeek: cohort.currentWeek,
    meter: {
      done: cohort.currentWeek,
      total: cohort.weeks,
      weeksLeft: cohort.weeks - cohort.currentWeek,
      endsOn: cohort.endsOn,
      lateStudents: 0,
      oldestWait: cohort.startsOn,
    },
    user: { av: initials(student.name), name: student.name },
  }
}
