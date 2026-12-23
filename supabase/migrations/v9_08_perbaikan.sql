-- LandingKit v9 · Perbaikan: membuat halaman baru gagal dengan
--   "function gen_random_bytes(integer) does not exist"
-- Penyebab: di Supabase, pgcrypto terpasang di skema `extensions`, sedangkan fungsi pemeriksa halaman
-- (check_page_rules) hanya mencari di skema `public`. Aman dijalankan ulang.
alter function public.check_page_rules() set search_path = public, extensions;
