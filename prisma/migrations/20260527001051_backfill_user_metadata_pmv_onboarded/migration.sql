-- 既存ユーザー（public.users.onboarded_at が NOT NULL のユーザー）の
-- auth.users.raw_user_meta_data に pmv_onboarded: true をマージする。
--
-- これにより middleware は user_metadata.pmv_onboarded を見るだけで
-- リダイレクト判定でき、毎リクエストで Prisma を叩く必要がなくなる。
--
-- public.users.onboarded_at は引き続き正規データとして保持。
-- user_metadata は高速判定用のキャッシュとして併用する。
--
-- Note: Prisma の shadow DB には auth スキーマが存在しないため IF EXISTS でガードする。
-- 本物の DB（Supabase）には auth.users があるので実行される。
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    UPDATE auth.users
    SET raw_user_meta_data =
      COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('pmv_onboarded', true)
    WHERE id IN (
      SELECT id FROM public.users WHERE onboarded_at IS NOT NULL
    );
  END IF;
END $$;
