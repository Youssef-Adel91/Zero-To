'use client'

import Link from 'next/link'
import { useFormState, useFormStatus } from 'react-dom'
import { signUpAction } from '@/app/auth-actions'
import type { AuthState } from '@/lib/types'

const ERRORS: Record<string, string> = {
  missing: 'اكتب الإيميل والباسورد.',
  weak: 'الباسورد لازم ٨ حروف على الأقل.',
  taken: 'الإيميل ده عنده حساب. ادخل بيه.',
  disabled: 'التسجيل مش متاح دلوقتي.',
}

function Send() {
  const { pending } = useFormStatus()
  return <button className="btn block" disabled={pending}>{pending ? 'ثانية واحدة…' : 'اعمل حساب وابدأ'}</button>
}

export default function StartForm() {
  const [state, action] = useFormState<AuthState, FormData>(signUpAction, { error: null })
  if ('notice' in state && state.notice === 'check_email') return <p className="note ok">بعتنالك رسالة تأكيد على الإيميل. افتح اللينك اللي فيها وارجع كمّل.</p>
  return (
    <form action={action}>
      {state.error ? <p className="note bad" role="alert">{ERRORS[state.error] ?? 'حصلت مشكلة. جرّب تاني.'}</p> : null}
      <input type="hidden" name="next" value="/journey/gate" />
      <label className="f">الاسم<input name="name" required autoComplete="name" /></label>
      <label className="f">الإيميل<input name="email" type="email" required autoComplete="email" dir="ltr" style={{ textAlign: 'right' }} /></label>
      <label className="f">الباسورد<input name="password" type="password" required minLength={8} autoComplete="new-password" /><span className="help">٨ حروف على الأقل.</span></label>
      <label className="f">رقم الموبايل<input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01X XXXX XXXX" dir="ltr" style={{ textAlign: 'right' }} /><span className="help">للمكالمة لو احتاجناها.</span></label>
      <div className="bottom">
        <Send />
        <Link href="/login?next=/journey" className="small muted">عندك حساب؟ ادخل</Link>
      </div>
    </form>
  )
}
