-- Lamanin v9.11 · Galeri "Dibuat dengan Lamanin".
-- Pemilik halaman ikut serta lewat pilihan "Tampilkan di galeri Lamanin" (content.seo.gallery),
-- superadmin memilih mana yang benar-benar tampil. Aman dijalankan ulang.

create table if not exists public.gallery_entries (
  page_id uuid primary key references public.pages(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'shown', 'hidden')),
  featured boolean not null default false,
  sort integer not null default 0,
  category text not null default '',
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.gallery_entries enable row level security;
drop policy if exists "admin kelola galeri" on public.gallery_entries;
create policy "admin kelola galeri" on public.gallery_entries for all
  using (public.is_admin()) with check (public.is_admin());

-- Halaman yang memenuhi syarat tampil di galeri publik:
-- halaman utama (bukan subhalaman), sudah terbit, pemilik ikut serta pada versi TERBIT,
-- tidak dikunci kata sandi, tidak disembunyikan dari Google, dan pemiliknya tidak dinonaktifkan.
create or replace function public.gallery_eligible(p public.pages)
returns boolean language sql stable security definer set search_path = public as $$
  select p.published
    and p.parent_id is null
    and p.published_content is not null
    and coalesce((p.published_content->'seo'->>'gallery')::boolean, false)
    and not coalesce((p.published_content->'seo'->>'noindex')::boolean, false)
    and p.access_hash is null
    and not coalesce((select suspended from public.profiles where id = p.owner_id), false)
$$;

-- Gambar kartu: gambar pratinjau link, atau gambar pertama dari bagian yang tidak disembunyikan
create or replace function public.gallery_image(c jsonb)
returns text language sql immutable as $$
  select coalesce(
    nullif(c->'seo'->>'ogImage', ''),
    (select v from jsonb_array_elements(coalesce(c->'blocks', '[]'::jsonb)) with ordinality b(blk, i),
       lateral (select coalesce(
         nullif(blk->'props'->>'image', ''),
         case when blk->'style'->>'bg' = 'image' then nullif(blk->'style'->>'bgImage', '') end,
         (select it->>'image' from jsonb_array_elements(case when jsonb_typeof(blk->'props'->'items') = 'array' then blk->'props'->'items' else '[]'::jsonb end) it
           where coalesce(it->>'image', '') ~ '^https?://' limit 1)) v) x
     where not coalesce((blk->>'hidden')::boolean, false) and v ~ '^https?://'
     order by i limit 1),
    '')
$$;

create or replace function public.gallery_card(p public.pages, e public.gallery_entries)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', p.id,
    'slug', p.slug,
    'custom_domain', p.custom_domain,
    'domain_verified', p.domain_verified,
    'title', coalesce(nullif(p.published_content->'seo'->>'title', ''), p.title),
    'description', left(coalesce(p.published_content->'seo'->>'description', ''), 160),
    'image', public.gallery_image(p.published_content),
    'category', coalesce(e.category, ''),
    'featured', coalesce(e.featured, false)
  )
$$;

-- Galeri publik (boleh dibaca siapa saja)
create or replace function public.gallery_public(p_limit integer default 60)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(card order by featured desc, sort, published_at desc), '[]'::jsonb) from (
    select public.gallery_card(p, e) card, e.featured, e.sort, p.published_at
    from public.gallery_entries e join public.pages p on p.id = e.page_id
    where e.status = 'shown' and public.gallery_eligible(p)
    order by e.featured desc, e.sort, p.published_at desc
    limit least(greatest(coalesce(p_limit, 60), 1), 200)
  ) x
$$;
grant execute on function public.gallery_public(integer) to anon, authenticated;

-- Superadmin: semua halaman yang ikut serta + status kurasinya
create or replace function public.admin_gallery_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  return coalesce((
    select jsonb_agg(public.gallery_card(p, e) || jsonb_build_object(
      'status', coalesce(e.status, 'pending'),
      'sort', coalesce(e.sort, 0),
      'eligible', public.gallery_eligible(p),
      'owner_email', (select email from public.profiles where id = p.owner_id),
      'published_at', p.published_at)
      order by (coalesce(e.status, 'pending') = 'pending') desc, coalesce(e.featured, false) desc, coalesce(e.sort, 0), p.published_at desc)
    from public.pages p left join public.gallery_entries e on e.page_id = p.id
    where p.parent_id is null and p.published
      and (coalesce((p.published_content->'seo'->>'gallery')::boolean, false) or e.page_id is not null)
  ), '[]'::jsonb);
end $$;
grant execute on function public.admin_gallery_list() to authenticated;

create or replace function public.admin_gallery_set(p_page uuid, p_status text, p_featured boolean default false, p_sort integer default 0, p_category text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  if p_status not in ('pending', 'shown', 'hidden') then raise exception 'Status tidak dikenal'; end if;
  insert into public.gallery_entries (page_id, status, featured, sort, category, reviewed_at)
  values (p_page, p_status, coalesce(p_featured, false), coalesce(p_sort, 0), left(coalesce(p_category, ''), 40), now())
  on conflict (page_id) do update set status = excluded.status, featured = excluded.featured,
    sort = excluded.sort, category = excluded.category, reviewed_at = now();
end $$;
grant execute on function public.admin_gallery_set(uuid, text, boolean, integer, text) to authenticated;
