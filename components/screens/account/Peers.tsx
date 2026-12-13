import { fill, num } from '@/lib/format'
import { meta, portal } from '@/lib/i18n'
import type { PeersView } from '@/lib/types'

const t = portal.peers

function Person({ initials, name, note }: { initials: string; name: string; note: string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-3 border-b border-linesoft last:border-b-0">
      <div className="w-8.5 h-8.5 flex-none rounded-full bg-teal-wash text-teal-deep flex items-center justify-center text-11.5 font-bold">
        {initials}
      </div>
      <b className="flex-1 text-13 font-semibold">{name}</b>
      <span className="text-11.5 text-muted">{note}</span>
    </div>
  )
}

/** Cohort mates by name and how many tasks they handed in; scores stay private. */
export default function Peers({ view }: { view: PeersView }) {
  return (
    <>
      <div className="phead">
        <h1>{meta.titles.studentPeers}</h1>
        <p>{view.cohortName ? fill(t.sub, { cohort: view.cohortName }) : t.noCohort}</p>
      </div>
      <div className="max-w-1040 grid gap-4 lg:grid-cols-2 items-start">
        <section className="card">
          <div className="card-h"><h2>{t.peersTitle}</h2></div>
          {view.peers.length === 0 ? <div className="p-5 text-12.5 text-muted">{t.none}</div> : null}
          {view.peers.map((peer) => (
            <Person key={peer.id} initials={peer.initials} name={peer.isMe ? `${peer.name} · ${t.me}` : peer.name}
              note={fill(t.submitted, { n: num(peer.submitted) })} />
          ))}
        </section>
        <section className="card">
          <div className="card-h"><h2>{t.trainersTitle}</h2></div>
          {view.trainers.map((trainer) => (
            <Person key={trainer.id} initials={trainer.initials} name={trainer.name} note={trainer.title} />
          ))}
        </section>
      </div>
    </>
  )
}
