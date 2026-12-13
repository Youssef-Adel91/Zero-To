-- Zero To LMS: reference content so the app has something to show on a fresh
-- project. Everything here is clearly marked as demo («تجريبي»), and no auth
-- user or personal data is created. Dates are relative to the day this runs.
-- Remove or replace it from the dashboard before real students join.

do $$
declare
  v_track uuid;
  v_cohort uuid;
  v_start date := (now() at time zone 'Africa/Cairo')::date - 14;
  v_axes uuid[] := '{}';
  v_axis uuid;
  v_task uuid;
  v_week int;
  v_names text[] := array['الشريحة والعميل', 'المشكلة', 'الحل والقيمة', 'السعر', 'البيع والتحويل', 'النمو'];
  v_titles text[] := array[
    'وصف الشركة في صفحة', 'تحديد شريحة العميل', 'جملة المشكلة بالأرقام', '5 مقابلات عميل',
    'خريطة الحل', 'عرض القيمة في سطرين', 'تسعير أول خطة', 'اختبار السعر مع 3 عملاء',
    'سكريبت أول مكالمة', 'قمع البيع بالأرقام', 'تكلفة جلب العميل', 'خطة الشهور التلاتة الجاية'];
  v_dq uuid;
  i int;
begin
  insert into public.tracks (name) values ('مسار المنتج (تجريبي)') returning id into v_track;
  insert into public.cohorts (name, badge_short, track_id, starts_on, ends_on, weeks, axis_count, span_weeks, total_tasks, seats_total, auto_enroll)
  values ('دفعة تجريبية', 'تج', v_track, v_start, v_start + 83, 12, 6, 2, 12, 20, true)
  returning id into v_cohort;

  for i in 1..6 loop
    insert into public.axes (cohort_id, name, position) values (v_cohort, v_names[i], i) returning id into v_axis;
    v_axes := v_axes || v_axis;
  end loop;

  for v_week in 1..12 loop
    insert into public.tasks (cohort_id, axis_id, week, position, title, brief, due_at)
    values (
      v_cohort, v_axes[((v_week - 1) / 2) + 1], v_week, 1, v_titles[v_week],
      'مهمة تجريبية: ' || v_titles[v_week] || '. اكتبها بكلامك وبأرقام من شركتك، من غير كلام عام.',
      ((v_start + v_week * 7 - 1) + time '23:59') at time zone 'Africa/Cairo'
    )
    returning id into v_task;

    insert into public.task_steps (task_id, position, text, progress_total) values
      (v_task, 1, 'اقرأ ملخص جلسة الأسبوع', null),
      (v_task, 2, 'اكتب مسودة أولى', null),
      (v_task, 3, 'راجعها على المعايير', 3),
      (v_task, 4, 'سلّم قبل 11:59 م', null);

    insert into public.rubric_criteria (task_id, position, name, hint, max_score) values
      (v_task, 1, 'الوضوح', 'حد من بره الشركة يفهمها من أول قراية؟', 10),
      (v_task, 2, 'الأرقام', 'فيه رقم حقيقي بدل الوصف؟', 10),
      (v_task, 3, 'التحديد', 'بتتكلم عن عميل واحد معروف مش «الكل»؟', 10),
      (v_task, 4, 'الخطوة الجاية', 'واضح هتعمل إيه بعد كده؟', 10);

    insert into public.sessions (cohort_id, title, starts_at, minutes, mode, prep_task_id, agenda, has_notes)
    values (
      v_cohort, 'جلسة الأسبوع ' || v_week || ': ' || v_titles[v_week],
      ((v_start + (v_week - 1) * 7 + 2) + time '19:00') at time zone 'Africa/Cairo',
      60, 'online', v_task,
      array['مراجعة تسليمات الأسبوع اللي فات', 'شرح ' || v_titles[v_week], 'أسئلة مفتوحة'],
      v_start + (v_week - 1) * 7 + 2 < (now() at time zone 'Africa/Cairo')::date
    );
  end loop;

  -- In-portal diagnostic: three axes, two questions each, three options.
  insert into public.diag_axes (name, position, note_low, note_mid, note_high) values
    ('فهم العميل', 1, 'ابدأ بمقابلات العملاء قبل أي حاجة.', 'عندك أساس، محتاج أرقام أكتر.', 'فاهم عميلك كويس.'),
    ('الأرقام', 2, 'محتاج تبدأ تقيس الأساسيات.', 'بتقيس جزء، كمّل الباقي.', 'أرقامك واضحة.'),
    ('البيع', 3, 'طريقة البيع محتاجة تتكتب.', 'فيه طريقة، محتاجة تتظبط.', 'عندك طريقة بيع واضحة.');

  for i in 1..6 loop
    insert into public.diag_questions (axis_id, position, text, seconds)
    values (
      (select d.id from public.diag_axes d where d.position = (i + 1) / 2),
      i,
      (array[
        'تقدر تسمّي 3 عملاء دفعوا لك الشهر اللي فات؟',
        'تعرف ليه آخر عميل اختارك بدل المنافس؟',
        'تعرف إيرادك الشهري بالظبط؟',
        'تعرف بتصرف كام عشان تجيب عميل واحد؟',
        'عندك خطوات مكتوبة لأول مكالمة بيع؟',
        'تعرف كام واحد من كل 10 بيسألوا بيشتروا؟'])[i],
      90
    )
    returning id into v_dq;
    insert into public.diag_options (question_id, position, text, points) values
      (v_dq, 1, 'لأ', 0), (v_dq, 2, 'تقريبًا', 1), (v_dq, 3, 'أيوه وبالأرقام', 2);
  end loop;

  -- Public funnel: a generic question bank. {story} and {file} are filled from the founder's input.
  insert into public.assess_question_bank (id, position, axis, text, why, gap_title, gap_body) values
    ('q_1', 1, 'الشريحة والسوق', 'مين بالظبط اللي بيدفع: صاحب الشركة، ولا مدير، ولا حد تاني؟',
      'بنيت السؤال على أول سطر كتبته: {story}.', 'مين بياخد قرار الشراء مش واضح', 'من غير الاسم ده رسالتك التسويقية بتكلّم الكل.'),
    ('q_2', 2, 'الشريحة والسوق', 'العميل اللي بيدفع لك: حجمه إيه بالأرقام (موظفين، فروع، إيراد)؟',
      'مش باين في {file} حجم العميل اللي بتستهدفه.', 'حجم العميل مش محدد', 'لما الحجم مش محدد، السعر والبيع بيبقوا تخمين.'),
    ('q_3', 3, 'التحويل', 'مين بيعمل أول مكالمة مع العميل، وإيه اللي بيتقال في أول دقيقتين؟',
      'السؤال ده بيكشف طريقة البيع اللي مش مكتوبة في {file}.', 'أول مكالمة مش مكتوبة', 'كل واحد بيبيع بطريقته، فالنتيجة مش بتتكرر.'),
    ('q_4', 4, 'التحويل', 'العميل بعد أول مكالمة: إيه الخطوة اللي بعدها بالظبط؟',
      'كتير من الشركات بتخسر العميل بين أول مكالمة والتانية.', 'مفيش خطوة بعد أول مكالمة', 'العميل بيسأل ويختفي لأن مفيش حاجة واضحة يعملها.'),
    ('q_5', 5, 'السعر', 'إيه السعر اللي بتقوله فعلًا في المكالمة، وبيتغير إمتى؟',
      'بنيت السؤال على كلامك: {story}.', 'السعر مش ثابت', 'لما السعر بيتغير من عميل للتاني الثقة بتقل.'),
    ('q_6', 6, 'النمو', 'بتصرف كام عشان تجيب عميل واحد جديد؟ لو مش عارف، بتحسب إيه دلوقتي؟',
      'مفيش في {file} أي رقم عن تكلفة العميل الجديد.', 'مفيش رقم لتكلفة جلب العميل', 'من غير الرقم ده مش هتعرف تكبر بأنهي طريقة.'),
    ('q_7', 7, 'النمو', 'لو جالك ضعف العملاء الشهر الجاي، مين هيخدمهم؟',
      'السؤال ده بيقيس جاهزية الفريق للنمو.', 'الفريق مش جاهز للنمو', 'النمو من غير ناس جاهزة بيكسر الخدمة.');

  -- Interview slots: Sunday to Thursday for the next three weeks, Cairo time.
  insert into public.interview_slots (starts_at)
  select (d::date + t) at time zone 'Africa/Cairo'
  from generate_series((now() at time zone 'Africa/Cairo')::date + 1, (now() at time zone 'Africa/Cairo')::date + 21, interval '1 day') d,
       unnest(array[time '11:00', time '12:30', time '14:00', time '16:00', time '17:30', time '19:00']) t
  where extract(dow from d) between 0 and 4
  on conflict (starts_at) do nothing;

  insert into public.ai_canned_replies (decision, text, cost_usd) values
    ('explain', 'خلّينا نمشيها خطوة خطوة. ارجع لجملة المشكلة اللي كتبتها واسأل نفسك: مين بالظبط اللي بيخسر، وبيخسر إيه؟ اكتب إجابتك وأنا أقولك هي محددة كفاية ولا لأ.', 0.006),
    ('no_write', 'مش هكتبها مكانك، لأن التسليم بيتقيّم على تفكيرك إنت. بس أقدر أوصّلك: ابدأ بنوع العميل، وبعدين حجمه، وبعدين مين اللي بياخد القرار. اكتب أول جزء وأنا أراجعه معاك.', 0.006),
    ('handoff', 'مش متأكد. معنديش بيانات أقدر أجاوب منها على ده، ومش هخمّن رقم أو اسم أو ميعاد. بعت سؤالك للمرشدة وهترد عليك هنا.', 0.006);
end;
$$;
