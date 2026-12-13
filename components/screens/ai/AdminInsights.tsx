import TraceLine from './TraceLine'
import { ai } from '@/lib/i18n'
import type { AiAdminView } from '@/lib/types'

/** Weekly insights for operations: the numbers, the summary, the next three moves. */
export default function AdminInsights({ view }: { view: AiAdminView }) {
  return (
    <>
      <div className="phead flex items-end gap-5">
        <div>
          <h1>{ai.admin.title}</h1>
          <p>{view.meta}</p>
        </div>
        <button className="btn btn-ghost btn-sm ms-auto" type="button">{ai.admin.export}</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-1040">
        {view.kpis.map((kpi) => (
          <div key={kpi.id} className="kpi">
            <div className="lab">{ai.admin.kpi[kpi.id]}</div>
            <div className="val">
              <bdi>{kpi.value}</bdi>
              {kpi.unit ? <small className="ms-1"><bdi>{kpi.unit}</bdi></small> : null}
            </div>
            <div className="foot">
              {kpi.trend ? <span className="up">{kpi.trend}</span> : null}
              {kpi.foot}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-130-70 items-start max-w-1040">
        <section className="card p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-11 font-bold text-faint">{ai.admin.summaryTitle}</span>
            <span className="text-11 text-faint">{ai.admin.summaryMeta}</span>
          </div>
          <p className="text-12.5 leading-2 mt-3">{view.summary.body}</p>
          <p className="text-11 text-faint leading-1.8 mt-4 pt-3 border-t border-linesoft">{view.summary.foot}</p>
        </section>

        <section className="card p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-11 font-bold text-faint">{ai.admin.actionsTitle}</span>
            <span className="text-11 text-faint">{ai.admin.actionsSub}</span>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {view.actions.map((action) => (
              <div key={action.id} className="flex gap-2.5 items-start">
                <span className="w-6 h-6 rounded-full bg-teal-wash text-teal-deep text-10 font-bold flex items-center justify-center shrink-0">
                  {action.initials}
                </span>
                <div className="min-w-0">
                  <b className="block text-12 font-semibold leading-1.5">{action.title}</b>
                  <p className="text-11 text-muted leading-1.85 mt-0.5">{action.body}</p>
                </div>
                <button className="ms-auto text-11 font-semibold text-teal-deep shrink-0" type="button">{ai.admin.open}</button>
              </div>
            ))}
          </div>
          <div className="text-10.5 text-faint leading-1.7 mt-4 pt-3 border-t border-linesoft">{ai.admin.foot}</div>
          <div className="mt-2"><TraceLine trace={view.trace} /></div>
        </section>
      </div>
    </>
  )
}
