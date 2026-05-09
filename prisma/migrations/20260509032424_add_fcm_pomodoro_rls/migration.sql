-- ============================================================
-- RLS ポリシー: fcm_tokens / pomodoro_schedules
--
-- - authenticated ロール: 自分のデータのみ CRUD
-- - service_role（Edge Function）: SELECT / UPDATE / DELETE
-- ============================================================

-- =========================
-- GRANT 権限
-- =========================

GRANT SELECT, INSERT, UPDATE, DELETE ON public.fcm_tokens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pomodoro_schedules TO authenticated;

-- =========================
-- fcm_tokens テーブル
-- =========================

ALTER TABLE public.fcm_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fcm_tokens_select" ON public.fcm_tokens
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "fcm_tokens_insert" ON public.fcm_tokens
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "fcm_tokens_update" ON public.fcm_tokens
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "fcm_tokens_delete" ON public.fcm_tokens
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- service_role（Edge Function からのアクセス）
CREATE POLICY "fcm_tokens_service_select" ON public.fcm_tokens
  FOR SELECT TO service_role
  USING (true);

CREATE POLICY "fcm_tokens_service_delete" ON public.fcm_tokens
  FOR DELETE TO service_role
  USING (true);

-- =========================
-- pomodoro_schedules テーブル
-- =========================

ALTER TABLE public.pomodoro_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pomodoro_schedules_select" ON public.pomodoro_schedules
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "pomodoro_schedules_insert" ON public.pomodoro_schedules
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "pomodoro_schedules_update" ON public.pomodoro_schedules
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "pomodoro_schedules_delete" ON public.pomodoro_schedules
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- service_role（Edge Function からのアクセス）
CREATE POLICY "pomodoro_schedules_service_select" ON public.pomodoro_schedules
  FOR SELECT TO service_role
  USING (true);

CREATE POLICY "pomodoro_schedules_service_update" ON public.pomodoro_schedules
  FOR UPDATE TO service_role
  USING (true)
  WITH CHECK (true);
