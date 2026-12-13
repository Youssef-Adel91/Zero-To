-- Supabase's own default privileges still grant new functions to anon.
-- The portal functions are for signed-in users only.
revoke execute on function public.me_shell(), public.me_dashboard(), public.me_tasks(), public.me_sessions(),
  public.me_submissions(), public.me_assessment(), public.me_assessment_answers(jsonb),
  public.me_submit_version(uuid, text, uuid) from public, anon;
revoke execute on all functions in schema private from public, anon;
grant execute on function private.fail(int, text, text), private.visitor_hash(text), private.upload_slot_open(text) to anon;
