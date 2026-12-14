const ar = {
  loading: 'بيتحمّل…',
  emptyTitle: 'مفيش حاجة هنا لسه',
  emptyBody: 'لما يبقى فيه بيانات هتظهر في الشاشة دي.',
  notEnrolledTitle: 'حسابك لسه مش في دفعة',
  notEnrolledBody: 'أول ما الإدارة تضيفك لدفعة، مهامك وجلساتك هتظهر هنا.',
  noCohortTitle: 'لسه مش متعيّن على دفعة',
  noCohortBody: 'أول ما الإدارة تحطك مرشد على دفعة، طلابها هيظهروا هنا.',
  errorTitle: 'البيانات ماجاتش',
  errorBody: 'الطلب فشل. جرّب تاني، ولو فضل يفشل يبقى فيه مشكلة في الاتصال.',
  retry: 'جرّب تاني',
  studentCount: { one: 'طالب واحد', two: 'طالبان', few: '{n} طلاب', many: '{n} طالبًا' },
  trackCount: { one: 'مسار واحد', two: 'مسارين', few: '{n} مسارات', many: '{n} مسارًا' },
  size: { kb: '{n} كيلو', mb: '{n} ميجا' },
  due: { future: 'باقي {days}', today: 'النهاردة آخر يوم', late: 'متأخرة {days}' },
}
export default ar
export type CommonDict = typeof ar
