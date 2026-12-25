import { redirect } from 'next/navigation'
import * as store from '@/lib/zt/store'
import { standing, verdict } from '@/lib/zt/state'
import { ar } from '@/components/zt/ui'

/** Every program screen starts here: an enrolled participant, their work and where they stand. */
export async function load() {
  const me = await store.viewer()
  const [app, work] = await Promise.all([store.getApplication(me.id), store.listWork(me.id)])
  if (app?.status !== 'enrolled') redirect('/journey')
  const st = standing(work)
  const v = verdict(work)
  const shell = {
    role: v?.withUs ? ('track' as const) : ('student' as const),
    name: me.name || 'مشارك',
    sub: v ? (v.withUs ? 'المسار المتقدم' : 'خلّصت البرنامج') : `الأسبوع ${ar(st.current)} من ٤`,
  }
  return { me, app, work, st, v, shell }
}
