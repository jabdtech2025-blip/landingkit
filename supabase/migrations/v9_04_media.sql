-- LandingKit v9 · Tahap 5 · Foto & media
-- Aman dijalankan ulang. Tanpa file ini aplikasi tetap jalan: unggahan memakai Supabase Storage seperti sebelumnya.

-- 1) Tempat penyimpanan tiap file: 'supabase' (lama) atau 'r2' (Cloudflare R2)
alter table public.media add column if not exists storage text not null default 'supabase';
alter table public.media drop constraint if exists media_storage_chk;
alter table public.media add constraint media_storage_chk check (storage in ('supabase', 'r2'));
create index if not exists media_storage_idx on public.media(storage) where storage = 'supabase';

-- 2) Ganti URL foto lama → URL baru di semua tempat foto bisa dipakai (dipanggil Edge Function media-r2 saat migrasi)
create or replace function public.replace_media_url(p_owner uuid, p_old text, p_new text)
returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; c int;
begin
  if coalesce(p_old, '') = '' or coalesce(p_new, '') = '' or p_old = p_new then return 0; end if;
  update public.pages set
    content = replace(content::text, p_old, p_new)::jsonb,
    published_content = case when published_content is null then null else replace(published_content::text, p_old, p_new)::jsonb end,
    scheduled_content = case when scheduled_content is null then null else replace(scheduled_content::text, p_old, p_new)::jsonb end
  where owner_id = p_owner and (content::text like '%' || p_old || '%' or coalesce(published_content::text, '') like '%' || p_old || '%'
    or coalesce(scheduled_content::text, '') like '%' || p_old || '%');
  get diagnostics c = row_count; n := n + c;
  update public.page_versions v set content = replace(v.content::text, p_old, p_new)::jsonb
    from public.pages p where p.id = v.page_id and p.owner_id = p_owner and v.content::text like '%' || p_old || '%';
  update public.global_sections set block = replace(block::text, p_old, p_new)::jsonb where owner_id = p_owner and block::text like '%' || p_old || '%';
  update public.profiles set brand = replace(brand::text, p_old, p_new)::jsonb where id = p_owner and coalesce(brand::text, '') like '%' || p_old || '%';
  begin
    update public.user_sections set block = replace(block::text, p_old, p_new)::jsonb where owner_id = p_owner and block::text like '%' || p_old || '%';
  exception when undefined_table then null; end;
  begin
    update public.user_templates set content = replace(content::text, p_old, p_new)::jsonb where owner_id = p_owner and content::text like '%' || p_old || '%';
  exception when undefined_table or undefined_column then null; end;
  begin
    update public.entries e set data = replace(e.data::text, p_old, p_new)::jsonb
      from public.collections k where k.id = e.collection_id and k.owner_id = p_owner and e.data::text like '%' || p_old || '%';
  exception when undefined_table or undefined_column then null; end;
  return n;
end $$;
revoke all on function public.replace_media_url(uuid, text, text) from public, anon, authenticated;
grant execute on function public.replace_media_url(uuid, text, text) to service_role;

-- 3) Ringkasan penyimpanan untuk dasbor admin
create or replace function public.admin_media_stats()
returns json language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin.'; end if;
  return (select json_build_object(
    'supabase_files', count(*) filter (where storage = 'supabase'),
    'supabase_bytes', coalesce(sum(size) filter (where storage = 'supabase'), 0),
    'r2_files', count(*) filter (where storage = 'r2'),
    'r2_bytes', coalesce(sum(size) filter (where storage = 'r2'), 0)) from public.media);
end $$;
grant execute on function public.admin_media_stats() to authenticated;
