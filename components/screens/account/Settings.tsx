import NameForm from './NameForm'
import { signOutAction } from '@/app/auth-actions'
import { auth, meta, portal } from '@/lib/i18n'
import type { AccountView } from '@/lib/types'

const t = portal.settings

/** The account screen: display name, sign-in email and sign-out. */
export default function Settings({ account, canSignOut }: { account: AccountView; canSignOut: boolean }) {
  return (
    <>
      <div className="phead">
        <h1>{meta.titles.studentSettings}</h1>
        <p>{t.sub}</p>
      </div>
      <div className="max-w-560 flex flex-col gap-4">
        <section className="card p-5 flex flex-col gap-4">
          <NameForm name={account.name} />
          <div>
            <div className="text-11 font-bold text-faint">{t.emailLabel}</div>
            <div className="text-13 mt-1.5"><bdi>{account.email ?? t.emailDemo}</bdi></div>
          </div>
        </section>
        {canSignOut ? (
          <section className="card p-5 flex items-center gap-3">
            <div className="flex-1">
              <b className="block text-13 font-semibold">{t.signOutTitle}</b>
              <span className="block text-11.5 text-muted mt-0.75">{t.signOutBody}</span>
            </div>
            <form action={signOutAction}>
              <button type="submit" className="btn btn-ghost h-9.5 px-4.5 text-12.5">{auth.signOut}</button>
            </form>
          </section>
        ) : null}
      </div>
    </>
  )
}
