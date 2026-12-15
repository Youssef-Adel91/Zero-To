import type { AuthDict } from '@/i18n/ar/auth'

const en: AuthDict = {
  home: 'Home',
  footer: 'Zero To · Cairo',
  panel: {
    eyebrow: 'Review',
    title: 'Someone reads your work.',
    text: 'A coach reads every submission and tells you what is missing and what came back on you.',
    photoAlt: 'A coach writing notes in a notebook, a student beside him reading them',
  },

  name: 'Your name',
  email: 'Email',
  password: 'Password',
  passwordHint: 'At least 8 characters.',
  newPassword: 'New password',
  confirmPassword: 'Confirm password',
  show: 'Show',
  hide: 'Hide',

  signInEyebrow: 'Sign in',
  title: 'Pick up where you left off.',
  lead: 'Use the email and password you signed up with.',
  forgotLink: 'Forgot your password?',
  signIn: 'Sign in',
  signInNote: 'One account for students, coaches and admins. After signing in, your page opens straight away.',
  noAccount: 'No account?',
  toSignUp: 'Create one',

  signUpEyebrow: 'New account',
  signupTitle: 'Start from what you have.',
  signupLead: 'New accounts join the open cohort as students. The free assessment opens after that.',
  signUp: 'Create account',
  haveAccount: 'Have an account?',
  toSignIn: 'Sign in',

  recover: 'Reset your password',
  signInWithEmail: 'Sign in with this email',
  resendConfirm: 'Send another confirmation email',

  checkTitle: 'Check your email.',
  checkLead: 'We sent a confirmation email to',
  checkSteps: [
    'Open the message from that address.',
    'Tap the link inside and your account opens straight away.',
    'No message? Look in Spam, or send another one below.',
  ],
  resendAgain: 'Send the email again',
  changeEmail: 'Change email',

  recoverEyebrow: 'Account recovery',
  forgotTitle: 'Forgot your password?',
  forgotLead: 'Enter the email you signed up with and we will send you a link to set a new password.',
  sendLink: 'Send the link',
  remembered: 'Remembered it?',

  sentTitle: 'Check your email.',
  sentLead: 'We sent a password reset link to',
  sentSteps: ['The link opens a page for a new password; it does not send you a password.', 'If the link has expired, ask for a new one below.'],
  sendNewLink: 'Send a new link',

  resetEyebrow: 'New password',
  resetTitle: 'Choose a new password.',
  resetLead: 'At least 8 characters, and something you do not use anywhere else.',
  saveAndSignIn: 'Save and sign in',
  backWithoutChange: 'Back to sign in without changing it?',

  expiredTitle: 'This link does not work.',
  expiredLead: 'The link has expired or was already used. Ask for a new one and we will send it to the same email.',
  expiredNote: 'Nothing was changed on your account.',
  requestNewLink: 'Ask for a new link',
  notYourEmail: 'Not your email?',
  otherAccount: 'Sign in with another account',

  cooldownBefore: 'You can send again in',
  seconds: 'seconds',

  signOut: 'Sign out',
  errors: {
    invalid: 'Wrong email or password.',
    missing: 'Enter your email and password.',
    weak: 'The password needs at least 8 characters.',
    taken: 'That email already has an account.',
    unconfirmed: 'You have not confirmed your email yet. Open the confirmation link we sent.',
    mismatch: 'The two passwords do not match.',
    same_password: 'The new password has to be different from the old one.',
    failed: 'Something went wrong. Try again in a moment.',
    disabled: 'Sign-in is not enabled in this build.',
  },
}
export default en
