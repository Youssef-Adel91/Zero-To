/**
 * One place that picks the active locale. Every screen imports its strings from
 * here, so NEXT_PUBLIC_LOCALE=en builds the English version with the same
 * components, keys and layout (dir flips to ltr).
 */
import arAdmin from '@/i18n/ar/admin'
import arAi from '@/i18n/ar/ai'
import arAssess from '@/i18n/ar/assess'
import arAssessFlow from '@/i18n/ar/assessFlow'
import arAuth from '@/i18n/ar/auth'
import arPortal from '@/i18n/ar/portal'
import arCohort from '@/i18n/ar/cohort'
import arCohorts from '@/i18n/ar/cohorts'
import arCommon from '@/i18n/ar/common'
import arDashboard from '@/i18n/ar/dashboard'
import arGrade from '@/i18n/ar/grade'
import arLanding from '@/i18n/ar/landing'
import arMeta from '@/i18n/ar/meta'
import arPayments from '@/i18n/ar/payments'
import arQueue from '@/i18n/ar/queue'
import arResult from '@/i18n/ar/result'
import arRubrics from '@/i18n/ar/rubrics'
import arSessions from '@/i18n/ar/sessions'
import arShell from '@/i18n/ar/shell'
import arSubmissions from '@/i18n/ar/submissions'
import arTasks from '@/i18n/ar/tasks'
import arTheme from '@/i18n/ar/theme'
import enAdmin from '@/i18n/en/admin'
import enAi from '@/i18n/en/ai'
import enAssess from '@/i18n/en/assess'
import enAssessFlow from '@/i18n/en/assessFlow'
import enAuth from '@/i18n/en/auth'
import enPortal from '@/i18n/en/portal'
import enCohort from '@/i18n/en/cohort'
import enCohorts from '@/i18n/en/cohorts'
import enCommon from '@/i18n/en/common'
import enDashboard from '@/i18n/en/dashboard'
import enGrade from '@/i18n/en/grade'
import enLanding from '@/i18n/en/landing'
import enMeta from '@/i18n/en/meta'
import enPayments from '@/i18n/en/payments'
import enQueue from '@/i18n/en/queue'
import enResult from '@/i18n/en/result'
import enRubrics from '@/i18n/en/rubrics'
import enSessions from '@/i18n/en/sessions'
import enShell from '@/i18n/en/shell'
import enSubmissions from '@/i18n/en/submissions'
import enTasks from '@/i18n/en/tasks'
import enTheme from '@/i18n/en/theme'

export const locale: 'ar' | 'en' = process.env.NEXT_PUBLIC_LOCALE === 'en' ? 'en' : 'ar'
export const dir = locale === 'ar' ? 'rtl' : 'ltr'

export const admin = locale === 'en' ? enAdmin : arAdmin
export const ai = locale === 'en' ? enAi : arAi
export const assess = locale === 'en' ? enAssess : arAssess
export const assessFlow = locale === 'en' ? enAssessFlow : arAssessFlow
export const auth = locale === 'en' ? enAuth : arAuth
export const portal = locale === 'en' ? enPortal : arPortal
export const cohort = locale === 'en' ? enCohort : arCohort
export const cohorts = locale === 'en' ? enCohorts : arCohorts
export const common = locale === 'en' ? enCommon : arCommon
export const dashboard = locale === 'en' ? enDashboard : arDashboard
export const landing = locale === 'en' ? enLanding : arLanding
export const meta = locale === 'en' ? enMeta : arMeta

export const grade = locale === 'en' ? enGrade : arGrade
export const payments = locale === 'en' ? enPayments : arPayments
export const queue = locale === 'en' ? enQueue : arQueue
export const result = locale === 'en' ? enResult : arResult
export const rubrics = locale === 'en' ? enRubrics : arRubrics
export const sessions = locale === 'en' ? enSessions : arSessions
export const shell = locale === 'en' ? enShell : arShell
export const submissions = locale === 'en' ? enSubmissions : arSubmissions
export const tasks = locale === 'en' ? enTasks : arTasks
export const theme = locale === 'en' ? enTheme : arTheme
