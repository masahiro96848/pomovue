-- ============================================================
-- users テーブルの RLS ポリシーを論理削除対応に更新
--
-- deleted_at IS NULL 条件を追加し、論理削除されたユーザーの
-- データに authenticated ロール経由でアクセスできないようにする。
--
-- Prisma は service_role で接続するため RLS バイパスだが、
-- Supabase Dashboard 等からの直接アクセスに対する防御層として機能する。
-- ============================================================

-- users_select: 論理削除されたユーザーは SELECT 不可
DROP POLICY IF EXISTS "users_select" ON public.users;
CREATE POLICY "users_select" ON public.users
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()) AND deleted_at IS NULL);

-- users_update: 論理削除されたユーザーは UPDATE 不可
DROP POLICY IF EXISTS "users_update" ON public.users;
CREATE POLICY "users_update" ON public.users
  FOR UPDATE TO authenticated
  USING (id = (select auth.uid()) AND deleted_at IS NULL)
  WITH CHECK (id = (select auth.uid()) AND deleted_at IS NULL);
