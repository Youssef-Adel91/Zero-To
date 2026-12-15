/**
 * Sign-in, sign-up and password recovery. Every string is the owner's final copy from
 * the reference build (zero-to-auth.html, Dec 15), word for word, except the few marked
 * "not in the reference": states the app needs that the reference does not draw.
 */
const ar = {
  // shell: header, photo panel, footer
  home: 'الرئيسية',
  footer: 'Zero To · القاهرة',
  panel: {
    eyebrow: 'المراجعة',
    title: 'فيه حد بيقرا شغلك.',
    text: 'مدرب بيقرا كل تسليم، ويكتبلك إيه اللي ناقص وإيه اللي رجع عليك.',
    photoAlt: 'مدرب بيكتب ملاحظات في نوتة، وطالبة جنبه بتقرا منها',
  },

  // fields
  name: 'اسمك',
  email: 'الإيميل',
  password: 'كلمة السر',
  passwordHint: '٨ حروف على الأقل.',
  newPassword: 'كلمة السر الجديدة',
  confirmPassword: 'تأكيد كلمة السر',
  show: 'إظهار',
  /** Not in the reference: the toggle's label once the password is showing. */
  hide: 'إخفاء',

  // 01 sign in
  signInEyebrow: 'الدخول',
  title: 'كمّل من اللي وقفت عنده.',
  lead: 'ادخل بالإيميل وكلمة السر اللي سجّلت بيهم.',
  forgotLink: 'نسيت كلمة السر؟',
  signIn: 'دخول',
  signInNote: 'نفس الحساب للطلاب والمرشدين والإدارة. بعد الدخول بتفتح صفحتك على طول.',
  noAccount: 'معندكش حساب؟',
  toSignUp: 'اعمل واحد',

  // 02 sign up
  signUpEyebrow: 'حساب جديد',
  signupTitle: 'ابدأ من اللي عندك.',
  signupLead: 'الحساب الجديد بيدخل الدفعة المفتوحة كطالب. والتقييم المجاني بيفتح بعد كده.',
  signUp: 'اعمل حساب',
  haveAccount: 'عندك حساب؟',
  toSignIn: 'ادخل',

  // 03 / 04 / 05 alert actions
  recover: 'استعيد كلمة السر',
  signInWithEmail: 'ادخل بالإيميل ده',
  resendConfirm: 'ابعت رسالة تأكيد تانية',

  // 06 check your email
  checkTitle: 'شوف إيميلك.',
  checkLead: 'بعتنا رسالة تأكيد على',
  checkSteps: [
    'افتح الرسالة من الإيميل ده.',
    'دوس على اللينك اللي فيها، وهيتفتح حسابك على طول.',
    'مفيش رسالة؟ بص في الـSpam، أو ابعت واحدة تانية من تحت.',
  ],
  resendAgain: 'ابعت الرسالة تاني',
  changeEmail: 'غيّر الإيميل',

  // 07 forgot password
  recoverEyebrow: 'استعادة الدخول',
  forgotTitle: 'نسيت كلمة السر؟',
  forgotLead: 'اكتب الإيميل اللي سجّلت بيه، وهنبعتلك لينك تعمل بيه كلمة سر جديدة.',
  sendLink: 'ابعت اللينك',
  remembered: 'رجعت تفتكرها؟',

  // 08 reset link sent
  sentTitle: 'بص على إيميلك.',
  sentLead: 'بعتنا لينك تغيير كلمة السر على',
  sentSteps: ['اللينك بيفتح صفحة كلمة سر جديدة، مش بيبعت كلمة سر.', 'لو اللينك انتهى، اطلب واحد جديد من تحت.'],
  sendNewLink: 'ابعت لينك جديد',

  // 09 new password
  resetEyebrow: 'كلمة سر جديدة',
  resetTitle: 'اختار كلمة سر جديدة.',
  resetLead: 'خلّيها ٨ حروف على الأقل، وحاجة مش مستخدمة في مكان تاني.',
  saveAndSignIn: 'احفظ وادخل',
  backWithoutChange: 'العودة للدخول من غير تغيير؟',

  // 10 link expired
  expiredTitle: 'اللينك مش شغال.',
  expiredLead: 'اللينك ده انتهى أو اتستخدم قبل كده. اطلب واحد جديد وهنبعتلك على نفس الإيميل.',
  expiredNote: 'مفيش تغيير اتعمل على حسابك.',
  requestNewLink: 'اطلب لينك جديد',
  notYourEmail: 'الإيميل ده مش بتاعك؟',
  otherAccount: 'ادخل بحساب تاني',

  // resend cooldown: «ينفع تبعت تاني بعد ٤٥ ثانية»
  cooldownBefore: 'ينفع تبعت تاني بعد',
  seconds: 'ثانية',

  signOut: 'خروج',
  errors: {
    invalid: 'الإيميل أو كلمة السر مش مظبوطين.',
    missing: 'اكتب الإيميل وكلمة السر.',
    weak: 'كلمة السر لازم تبقى 8 حروف على الأقل.',
    taken: 'الإيميل ده عليه حساب بالفعل.',
    unconfirmed: 'لسه ما أكّدتش الإيميل. افتح لينك التأكيد اللي بعتناه.',
    mismatch: 'كلمتين السر مش زي بعض.',
    /** Not in the reference: Supabase refuses a new password equal to the old one. */
    same_password: 'كلمة السر الجديدة لازم تبقى مختلفة عن القديمة.',
    failed: 'حصلت مشكلة، جرّب تاني بعد شوية.',
    disabled: 'تسجيل الدخول مش متفعّل في النسخة دي.',
  },
}
export default ar
export type AuthDict = typeof ar
