import type { AuthDict } from '@/i18n/ar/auth'

const en: AuthDict = {
  title: 'Sign in to Zero To',
  lead: 'Use the email and password you signed up with.',
  signupTitle: 'New account',
  signupLead: 'New accounts join the open cohort as students. Mentors and admins are set up from the admin side.',
  name: 'Your name',
  email: 'Email',
  password: 'Password',
  passwordHint: 'At least 8 characters',
  signIn: 'Sign in',
  signUp: 'Create account',
  toSignUp: 'No account? Create one',
  toSignIn: 'Have an account? Sign in',
  signOut: 'Sign out',
  checkEmail: 'We sent you a confirmation email. Open its link, then sign in here.',
  errors: {
    invalid: 'Wrong email or password.',
    missing: 'Enter your email and password.',
    weak: 'The password needs at least 8 characters.',
    taken: 'That email already has an account. Try signing in.',
    unconfirmed: 'Confirm your email first, using the link we sent.',
    failed: 'Something went wrong. Try again in a moment.',
    disabled: 'Sign-in is not enabled in this build.',
  },
}
export default en
