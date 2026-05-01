-- ============================================================
-- RLS (Row Level Security) ポリシー設定
--
-- 全テーブルに対して、認証済みユーザーが自分のデータのみ
-- CRUD できるポリシーを設定する。
--
-- パフォーマンス最適化:
--   - (select auth.uid()) でクエリごとに1回だけ評価
--   - TO authenticated で未認証リクエストをスキップ
-- ============================================================

-- =========================
-- auth スキーマ互換（Prisma shadow DB 用）
-- =========================
-- Supabase 環境では auth スキーマと auth.uid() が既に存在する。
-- Prisma の shadow database には存在しないためスタブを作成する。
-- 既存環境では権限エラーを無視してスキップする。

DO $$
BEGIN
  CREATE SCHEMA IF NOT EXISTS auth;

  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    CREATE FUNCTION auth.uid()
    RETURNS uuid
    LANGUAGE sql
    STABLE
    AS $func$
      SELECT COALESCE(
        current_setting('request.jwt.claim.sub', true),
        (current_setting('request.jwt.claims', true)::jsonb ->> 'sub')
      )::uuid
    $func$;
  END IF;

EXCEPTION
  WHEN insufficient_privilege THEN
    NULL;
END
$$;

-- ロール作成（既に存在する場合はスキップ）
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
END
$$;

-- =========================
-- GRANT 権限
-- =========================
-- authenticated ロールに全テーブルへのアクセス権を付与
-- （Prisma は service_role で接続するため RLS バイパスだが、
--   防御層として設定しておく）

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.milestones TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.time_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_reviews TO authenticated;

-- =========================
-- RLS 有効化
-- =========================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_reviews ENABLE ROW LEVEL SECURITY;

-- =========================
-- users テーブル
-- =========================

CREATE POLICY "users_select" ON public.users
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()));

CREATE POLICY "users_update" ON public.users
  FOR UPDATE TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

-- users の INSERT は Auth トリガー経由のみ（アプリからは不要）
-- users の DELETE は設定画面のアカウント削除（service_role 経由）

-- =========================
-- goals テーブル
-- =========================

CREATE POLICY "goals_select" ON public.goals
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "goals_insert" ON public.goals
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "goals_update" ON public.goals
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "goals_delete" ON public.goals
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- =========================
-- milestones テーブル
-- =========================

CREATE POLICY "milestones_select" ON public.milestones
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "milestones_insert" ON public.milestones
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "milestones_update" ON public.milestones
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "milestones_delete" ON public.milestones
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- =========================
-- tasks テーブル
-- =========================

CREATE POLICY "tasks_select" ON public.tasks
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "tasks_insert" ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "tasks_update" ON public.tasks
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "tasks_delete" ON public.tasks
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- =========================
-- time_entries テーブル
-- =========================

CREATE POLICY "time_entries_select" ON public.time_entries
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "time_entries_insert" ON public.time_entries
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "time_entries_update" ON public.time_entries
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "time_entries_delete" ON public.time_entries
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- =========================
-- weekly_reviews テーブル
-- =========================

CREATE POLICY "weekly_reviews_select" ON public.weekly_reviews
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "weekly_reviews_insert" ON public.weekly_reviews
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "weekly_reviews_update" ON public.weekly_reviews
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "weekly_reviews_delete" ON public.weekly_reviews
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));
