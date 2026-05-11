-- service_role に pomodoro_schedules と fcm_tokens テーブルへのアクセス権限を付与
-- Supabase Edge Function (send-push-notification) が service_role キーで
-- これらのテーブルにアクセスするために必要

GRANT ALL ON public.pomodoro_schedules TO service_role;
GRANT ALL ON public.fcm_tokens TO service_role;
