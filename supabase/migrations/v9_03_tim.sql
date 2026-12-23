-- LandingKit v9 · Tahap 4 (Editor II): gaya merek global, komentar tim, review sebelum terbit, review klien
-- Jalankan setelah v9_02_editor.sql. Aman dijalankan ulang.
-- Sebelum dijalankan: editor tetap normal; tombol komentar/review/terapkan merek menampilkan pesan "belum aktif".

-- ================= GAYA MEREK GLOBAL =================
-- Halaman dengan theme.followBrand = true ikut berubah saat gaya merek akun diubah (draf DAN versi terbit).

create or replace function public.brand_theme(t jsonb, b jsonb)
returns jsonb language sql immutable as $$
  select coalesce(t, '{}'::jsonb)
    || jsonb_strip_nulls(jsonb_build_object(
         'primary', nullif(b->>'primary', ''), 'font', nullif(b->>'font', ''), 'headingFont', nullif(b->>'headingFont', ''),
         'radius', nullif(b->>'radius', ''), 'headingWeight', nullif(b->>'headingWeight', ''), 'card', nullif(b->>'card', '')))
    || case when nullif(b->>'accent', '') is not null
         then jsonb_build_object('colors', coalesce(t->'colors', '{}'::jsonb) || jsonb_build_object('accent', b->>'accent'))
         else '{}'::jsonb end
    || case when coalesce(b->>'buttonShape', '') <> '' or coalesce(b->>'buttonStyle', '') <> ''
         then jsonb_build_object('button', coalesce(t->'button', '{}'::jsonb)
                || jsonb_strip_nulls(jsonb_build_object('shape', nullif(b->>'buttonShape', ''), 'style', nullif(b->>'buttonStyle', ''))))
         else '{}'::jsonb end
$$;

/** Terapkan gaya merek pemilik ke semua halamannya yang "mengikuti gaya merek". Mengembalikan jumlah halaman. */
create or replace function public.apply_brand_style()
returns int language plpgsql security definer set search_path = public as $$
declare v_brand jsonb; n int;
begin
  if auth.uid() is null then raise exception 'Silakan masuk dulu'; end if;
  select coalesce(brand, '{}'::jsonb) into v_brand from public.profiles where id = auth.uid();
  update public.pages set
    content = jsonb_set(content, '{theme}', public.brand_theme(content->'theme', v_brand)),
    published_content = case
      when published_content is not null and coalesce((published_content->'theme'->>'followBrand')::boolean, false)
      then jsonb_set(published_content, '{theme}', public.brand_theme(published_content->'theme', v_brand))
      else published_content end
  where owner_id = auth.uid() and coalesce((content->'theme'->>'followBrand')::boolean, false);
  get diagnostics n = row_count;
  return n;
end $$;

-- ================= REVIEW SEBELUM TERBIT =================
alter table public.profiles add column if not exists require_review boolean not null default false;
alter table public.pages add column if not exists review_requested_at timestamptz;
alter table public.pages add column if not exists review_requested_by uuid references public.profiles(id) on delete set null;

/** true bila pemanggil wajib mengajukan review (anggota tim, pemilik mewajibkan review) */
create or replace function public.must_request_review(p_owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is distinct from p_owner and not public.is_admin()
     and coalesce((select require_review from public.profiles where id = p_owner), false)
$$;

create or replace function public.publish_page(p_page uuid)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; v_owner uuid;
begin
  select owner_id into v_owner from public.pages where id = p_page;
  if v_owner is not null and public.must_request_review(v_owner) then
    raise exception 'Halaman ini perlu persetujuan pemilik sebelum terbit. Gunakan "Ajukan untuk terbit".';
  end if;
  update public.pages set published = true, published_content = content, published_at = now(),
    scheduled_content = null, scheduled_at = null, review_requested_at = null, review_requested_by = null
  where id = p_page and (public.can_edit(owner_id) or public.is_admin())
  returning * into pg;
  if pg.id is null then raise exception 'Halaman tidak ditemukan'; end if;
  insert into public.page_versions (page_id, owner_id, title, label, content) values (pg.id, pg.owner_id, pg.title, 'Diterbitkan', pg.content);
  return to_json(pg);
end $$;

create or replace function public.schedule_page(p_page uuid, p_at timestamptz)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; v_owner uuid;
begin
  select owner_id into v_owner from public.pages where id = p_page;
  if p_at is not null and v_owner is not null and public.must_request_review(v_owner) then
    raise exception 'Halaman ini perlu persetujuan pemilik sebelum terbit. Gunakan "Ajukan untuk terbit".';
  end if;
  if p_at is not null and p_at <= now() then raise exception 'Waktu jadwal harus di masa depan'; end if;
  update public.pages set scheduled_content = case when p_at is null then null else content end, scheduled_at = p_at
  where id = p_page and (public.can_edit(owner_id) or public.is_admin())
  returning * into pg;
  if pg.id is null then raise exception 'Halaman tidak ditemukan'; end if;
  return to_json(pg);
end $$;

-- ================= KOMENTAR =================
create table if not exists public.page_comments (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  block_id text,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null check (char_length(author_name) between 1 and 80),
  kind text not null default 'comment' check (kind in ('comment', 'approval', 'review', 'return')),
  body text not null check (char_length(body) between 1 and 2000),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists page_comments_page_idx on public.page_comments(page_id, created_at);
alter table public.page_comments enable row level security;

drop policy if exists "baca komentar" on public.page_comments;
create policy "baca komentar" on public.page_comments for select using (public.can_access(owner_id));
-- anggota "Lihat saja" juga boleh berkomentar
drop policy if exists "tulis komentar" on public.page_comments;
create policy "tulis komentar" on public.page_comments for insert with check (public.can_access(owner_id) and author_id = auth.uid());
drop policy if exists "selesaikan komentar" on public.page_comments;
create policy "selesaikan komentar" on public.page_comments for update using (public.can_edit(owner_id) or author_id = auth.uid());
drop policy if exists "hapus komentar" on public.page_comments;
create policy "hapus komentar" on public.page_comments for delete using (author_id = auth.uid() or owner_id = auth.uid());

create or replace function public.page_comment_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select owner_id into new.owner_id from public.pages where id = new.page_id;
  if new.owner_id is null then raise exception 'Halaman tidak ditemukan'; end if;
  if (select count(*) from public.page_comments where page_id = new.page_id) >= 500 then
    raise exception 'Komentar di halaman ini sudah terlalu banyak. Hapus yang sudah selesai.';
  end if;
  new.body := btrim(new.body); new.author_name := btrim(new.author_name);
  return new;
end $$;
drop trigger if exists page_comments_guard on public.page_comments;
create trigger page_comments_guard before insert on public.page_comments for each row execute function public.page_comment_guard();

/** Anggota tim mengajukan halaman untuk diterbitkan pemilik */
create or replace function public.request_review(p_page uuid, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_name text;
begin
  select owner_id into v_owner from public.pages where id = p_page;
  if v_owner is null or not public.can_edit(v_owner) then raise exception 'Halaman tidak ditemukan'; end if;
  select coalesce(nullif(full_name, ''), email) into v_name from public.profiles where id = auth.uid();
  update public.pages set review_requested_at = now(), review_requested_by = auth.uid() where id = p_page;
  insert into public.page_comments (page_id, owner_id, author_id, author_name, kind, body)
  values (p_page, v_owner, auth.uid(), coalesce(v_name, 'Anggota tim'), 'review',
          coalesce(nullif(btrim(p_note), ''), 'Mengajukan halaman ini untuk diterbitkan.'));
end $$;

/** Pemilik mengembalikan ajuan dengan catatan */
create or replace function public.return_review(p_page uuid, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_name text;
begin
  select owner_id into v_owner from public.pages where id = p_page;
  if v_owner is null or (v_owner <> auth.uid() and not public.is_admin()) then raise exception 'Hanya pemilik yang bisa mengembalikan ajuan'; end if;
  select coalesce(nullif(full_name, ''), email) into v_name from public.profiles where id = auth.uid();
  update public.pages set review_requested_at = null, review_requested_by = null where id = p_page;
  insert into public.page_comments (page_id, owner_id, author_id, author_name, kind, body)
  values (p_page, v_owner, auth.uid(), coalesce(v_name, 'Pemilik'), 'return', coalesce(nullif(btrim(p_note), ''), 'Perlu diperbaiki dulu.'));
end $$;

-- ================= REVIEW KLIEN (tanpa login, lewat tautan pratinjau) =================
create or replace function public.review_comments(p_slug text, p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_page uuid;
begin
  select id into v_page from public.pages where slug = p_slug and preview_token = p_token;
  if v_page is null then return null; end if;
  return coalesce((select json_agg(json_build_object('id', c.id, 'block_id', c.block_id, 'author_name', c.author_name, 'kind', c.kind,
           'body', c.body, 'resolved', c.resolved, 'created_at', c.created_at) order by c.created_at)
         from public.page_comments c where c.page_id = v_page and c.author_id is null), '[]'::json); -- hanya catatan klien; diskusi internal tim tidak ditampilkan
end $$;

create or replace function public.add_review_comment(p_slug text, p_token uuid, p_block text, p_name text, p_body text, p_kind text default 'comment')
returns void language plpgsql security definer set search_path = public as $$
declare v_page uuid; v_owner uuid;
begin
  select id, owner_id into v_page, v_owner from public.pages where slug = p_slug and preview_token = p_token;
  if v_page is null then raise exception 'Tautan review tidak berlaku lagi'; end if;
  if p_kind not in ('comment', 'approval') then raise exception 'Jenis tidak valid'; end if;
  if coalesce(btrim(p_name), '') = '' then raise exception 'Isi nama Anda dulu'; end if;
  if not public.throttle_hit('review:' || v_page::text, 30, interval '1 hour') then
    raise exception 'Terlalu banyak komentar. Coba lagi nanti.';
  end if;
  insert into public.page_comments (page_id, owner_id, block_id, author_id, author_name, kind, body)
  values (v_page, v_owner, nullif(left(p_block, 40), ''), null, left(btrim(p_name), 60) || ' (klien)', p_kind,
          case when p_kind = 'approval' then coalesce(nullif(btrim(p_body), ''), 'Halaman disetujui.') else left(p_body, 2000) end);
end $$;

-- ================= HAK AKSES =================
revoke execute on function public.apply_brand_style() from anon, public;
grant execute on function public.apply_brand_style() to authenticated;
grant execute on function public.request_review(uuid, text) to authenticated;
grant execute on function public.return_review(uuid, text) to authenticated;
grant execute on function public.review_comments(text, uuid) to anon, authenticated;
grant execute on function public.add_review_comment(text, uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.publish_page(uuid) to authenticated;
grant execute on function public.schedule_page(uuid, timestamptz) to authenticated;
