-- Lamanin v9.10 · Editor lengkap: unggah berkas di formulir & halaman berkata sandi.
-- Aman dijalankan ulang.

-- ---------- 1. Unggah berkas dari formulir pengunjung ----------
-- Bucket privat: pengunjung hanya bisa MENGUNGGAH ke folder halaman yang sudah terbit;
-- hanya pemilik halaman (dan anggota tim) yang bisa membuka berkasnya lewat tautan sementara.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lead-files', 'lead-files', false, 5242880, array[
  'image/jpeg','image/png','image/webp','image/gif','image/heic','application/pdf',
  'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.lead_file_page_ok(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pages
    where id::text = (storage.foldername(p_name))[1] and published)
$$;
grant execute on function public.lead_file_page_ok(text) to anon, authenticated;

create or replace function public.lead_file_owner(p_name text)
returns uuid language sql stable security definer set search_path = public as $$
  select owner_id from public.pages where id::text = (storage.foldername(p_name))[1]
$$;
grant execute on function public.lead_file_owner(text) to authenticated;

drop policy if exists "berkas lead unggah pengunjung" on storage.objects;
create policy "berkas lead unggah pengunjung" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'lead-files' and public.lead_file_page_ok(name));
drop policy if exists "berkas lead baca pemilik" on storage.objects;
create policy "berkas lead baca pemilik" on storage.objects for select to authenticated
  using (bucket_id = 'lead-files' and public.can_access(public.lead_file_owner(name)));
drop policy if exists "berkas lead hapus pemilik" on storage.objects;
create policy "berkas lead hapus pemilik" on storage.objects for delete to authenticated
  using (bucket_id = 'lead-files' and public.can_edit(public.lead_file_owner(name)));

-- PDF di Pustaka media (brosur, katalog, formulir untuk blok Unduhan): maks. 10 MB
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','application/pdf']
where id = 'media';

-- ---------- 2. Halaman berkata sandi ----------
alter table public.pages add column if not exists access_hash text;

/* Pemilik memasang / melepas kata sandi (kosong = lepas). Hash bcrypt, tidak pernah dikirim ke pengunjung. */
create or replace function public.set_page_password(p_page uuid, p_password text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare pg public.pages;
begin
  select * into pg from public.pages where id = p_page;
  if pg.id is null or not public.can_edit(pg.owner_id) then raise exception 'Halaman tidak ditemukan'; end if;
  if coalesce(trim(p_password), '') = '' then
    update public.pages set access_hash = null where id = p_page;
  else
    if length(p_password) < 4 then raise exception 'Kata sandi minimal 4 karakter'; end if;
    update public.pages set access_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 8)) where id = p_page;
  end if;
end $$;
grant execute on function public.set_page_password(uuid, text) to authenticated;

/* true bila halaman terkunci dan kata sandi kosong/salah */
create or replace function public.page_locked(pg public.pages, p_password text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select pg.access_hash is not null
    and (p_password is null or extensions.crypt(p_password, pg.access_hash) <> pg.access_hash)
$$;
revoke execute on function public.page_locked(public.pages, text) from anon, authenticated, public;

/* Isi pengganti untuk halaman terkunci: hanya judul, tanpa blok, tidak diindeks */
create or replace function public.locked_payload(pg public.pages, p_site uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'locked', true,
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'sub_path', pg.sub_path,
      'content', jsonb_build_object(
        'theme', coalesce(pg.published_content, pg.content)->'theme',
        'seo', jsonb_build_object('title', coalesce(pg.published_content, pg.content)->'seo'->>'title', 'description', 'Halaman ini dilindungi kata sandi.', 'whatsapp', '', 'noindex', true),
        'blocks', '[]'::jsonb)),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', '{}'::json, 'collections', '{}'::json,
    'site', public.site_payload(p_site))
$$;
revoke execute on function public.locked_payload(public.pages, uuid) from anon, authenticated, public;

drop function if exists public.get_public_page(text, text);
create or replace function public.get_public_page(p_slug text default null, p_domain text default null, p_password text default null)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; v_content jsonb; extra json;
begin
  perform public.run_due_schedules();
  pg := public.find_site_root(p_slug, p_domain);
  if pg.id is null then return null; end if;
  if public.page_locked(pg, p_password) then return public.locked_payload(pg, pg.id); end if;
  v_content := coalesce(pg.published_content, pg.content);
  extra := public.page_payload(pg.owner_id, v_content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', v_content),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', extra->'globals', 'collections', extra->'collections',
    'site', public.site_payload(pg.id)
  );
end $$;
grant execute on function public.get_public_page(text, text, text) to anon, authenticated;

drop function if exists public.get_public_subpage(text, text, text);
create or replace function public.get_public_subpage(p_slug text, p_domain text, p_sub text, p_password text default null)
returns json language plpgsql security definer set search_path = public as $$
declare r public.pages; pg public.pages; v_content jsonb; extra json;
begin
  perform public.run_due_schedules();
  r := public.find_site_root(p_slug, p_domain);
  if r.id is null then return null; end if;
  select * into pg from public.pages where parent_id = r.id and sub_path = lower(p_sub) and published;
  if pg.id is null then return null; end if;
  if public.page_locked(pg, p_password) then return public.locked_payload(pg, r.id); end if;
  v_content := coalesce(pg.published_content, pg.content);
  extra := public.page_payload(pg.owner_id, v_content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', v_content, 'sub_path', pg.sub_path),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', extra->'globals', 'collections', extra->'collections',
    'site', public.site_payload(r.id)
  );
end $$;
grant execute on function public.get_public_subpage(text, text, text, text) to anon, authenticated;

-- formulir & ucapan di halaman terkunci tetap bisa dikirim setelah sandi benar (dicek di sisi tampilan);
-- berkas unggahan tetap privat untuk pemilik.
notify pgrst, 'reload schema';
