-- LandingKit v9 · Tahap 6 · Situs & SEO
-- Aman dijalankan ulang. Tanpa file ini: halaman tunggal tetap berjalan seperti biasa, menu "Subhalaman" menampilkan
-- pesan bahwa migrasi belum dijalankan.

-- 1) Kuota subhalaman per situs (diatur di Superadmin → Paket)
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'plans' and column_name = 'subpages') then
    alter table public.plans add column subpages int not null default 0 check (subpages >= 0);
    update public.plans set subpages = case when id = 'free' or billing = 'once' then 0 when custom_domain then 20 else 5 end;
  end if;
end $$;

-- 2) Subhalaman: halaman anak dengan alamat /tentang, /layanan, … di bawah halaman utama
alter table public.pages add column if not exists parent_id uuid references public.pages(id) on delete cascade;
alter table public.pages add column if not exists sub_path text;
alter table public.pages add column if not exists sort int not null default 0;
create unique index if not exists pages_sub_path_uniq on public.pages(parent_id, sub_path) where parent_id is not null;
create index if not exists pages_parent_idx on public.pages(parent_id) where parent_id is not null;

create or replace function public.reserved_sub_path(p text)
returns boolean language sql immutable as $$
  select p = any (array['p','api','admin','dashboard','editor','masuk','daftar','sitemap','robots','feed','rss','assets','static'])
$$;

create or replace function public.page_site_rules()
returns trigger language plpgsql security definer set search_path = public as $$
declare par public.pages; cnt int;
begin
  if new.parent_id is null then new.sub_path := null; return new; end if;
  if tg_op = 'UPDATE' and new.parent_id is distinct from old.parent_id and not public.is_admin() then
    raise exception 'Subhalaman tidak bisa dipindah ke situs lain.';
  end if;
  select * into par from public.pages where id = new.parent_id;
  if par.id is null then raise exception 'Halaman utama tidak ditemukan.'; end if;
  if par.parent_id is not null then raise exception 'Subhalaman tidak bisa punya subhalaman lagi.'; end if;
  if par.owner_id <> new.owner_id then raise exception 'Subhalaman harus milik pemilik yang sama.'; end if;
  new.sub_path := lower(btrim(coalesce(new.sub_path, '')));
  if new.sub_path !~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$' then
    raise exception 'Alamat subhalaman hanya boleh huruf kecil, angka, dan tanda hubung (mis. tentang-kami).';
  end if;
  if public.reserved_sub_path(new.sub_path) then raise exception 'Alamat "/%" tidak tersedia.', new.sub_path; end if;
  new.custom_domain := null; -- domain mengikuti halaman utama
  if tg_op = 'INSERT' then
    select count(*) into cnt from public.pages where parent_id = new.parent_id;
    if cnt >= coalesce((select subpages from public.plans where id = public.effective_plan(new.owner_id)), 0) then
      raise exception 'Batas subhalaman paket Anda sudah tercapai. Silakan upgrade.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists page_site_rules on public.pages;
create trigger page_site_rules before insert or update on public.pages for each row execute function public.page_site_rules();

create or replace function public.check_page_rules()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  plan text := public.effective_plan(new.owner_id);
  cnt int;
  trusted boolean := auth.uid() is null or public.is_admin() or public.lk_trusted();
begin
  -- slug terlarang hanya diperiksa saat dibuat/diubah, agar halaman lama tetap jalan
  if (tg_op = 'INSERT' or new.slug is distinct from old.slug) and public.reserved_slug(new.slug) and not public.is_admin() then
    raise exception 'Slug "%" tidak tersedia', new.slug;
  end if;
  -- v9: subhalaman situs tidak dihitung sebagai landing page; batasnya per situs (plans.subpages)
  if tg_op = 'INSERT' and new.parent_id is null then
    select count(*) into cnt from public.pages where owner_id = new.owner_id and parent_id is null;
    if cnt >= public.plan_page_limit(plan) then
      raise exception 'Batas halaman paket Anda sudah tercapai. Silakan upgrade.';
    end if;
  end if;
  new.custom_domain := nullif(lower(btrim(coalesce(new.custom_domain, ''))), '');
  if new.webhook_url = '' then new.webhook_url := null; end if;
  if new.custom_domain is not null then
    if not public.plan_has(new.owner_id, 'custom_domain') then
      raise exception 'Domain sendiri tidak tersedia di paket Anda. Silakan upgrade.';
    end if;
    if new.custom_domain !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$' or length(new.custom_domain) > 253 then
      raise exception 'Format domain tidak valid';
    end if;
    if new.custom_domain ~ '(^|\.)(vercel\.app|netlify\.app|supabase\.co|landingkit\.id)$' then
      raise exception 'Domain ini tidak bisa dipakai';
    end if;
  end if;
  -- domain berubah → wajib verifikasi ulang dengan token baru; pengguna tidak bisa menandai sendiri
  if tg_op = 'INSERT' then
    if not trusted then new.domain_verified := false; end if;
    new.domain_token := encode(gen_random_bytes(9), 'hex');
  elsif new.custom_domain is distinct from old.custom_domain then
    new.domain_verified := false;
    new.domain_token := encode(gen_random_bytes(9), 'hex');
  elsif not trusted then
    new.domain_verified := old.domain_verified;
    new.domain_token := old.domain_token;
  end if;
  if not public.plan_has(new.owner_id, 'integrations') then
    if new.webhook_url is not null then raise exception 'Webhook tidak tersedia di paket Anda. Silakan upgrade.'; end if;
    new.content := new.content - 'tracking';
    if new.published_content is not null then new.published_content := new.published_content - 'tracking'; end if;
  end if;
  if not public.plan_has(new.owner_id, 'custom_css') then
    new.content := new.content - 'customCss';
    if new.published_content is not null then new.published_content := new.published_content - 'customCss'; end if;
  end if;
  if new.scheduled_at is not null and not public.plan_has(new.owner_id, 'schedule') then
    raise exception 'Jadwal terbit tidak tersedia di paket Anda. Silakan upgrade.';
  end if;
  if new.webhook_url is not null and new.webhook_url !~ '^https://' then
    raise exception 'URL webhook harus diawali https://';
  end if;
  if tg_op = 'UPDATE' and not public.is_admin() and not public.lk_trusted() then
    new.views := old.views;
    new.owner_id := old.owner_id;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- 3) Data navigasi situs: halaman utama + subhalaman yang sudah terbit
create or replace function public.site_payload(p_root uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'root_slug', r.slug, 'root_title', r.title,
    'pages', coalesce((select json_agg(json_build_object('title', c.title, 'path', c.sub_path) order by c.sort, c.created_at)
      from public.pages c where c.parent_id = r.id and c.published), '[]'::json))
  from public.pages r where r.id = p_root
$$;
revoke execute on function public.site_payload(uuid) from anon, authenticated, public;

create or replace function public.find_site_root(p_slug text, p_domain text)
returns public.pages language sql stable security definer set search_path = public as $$
  select p.* from public.pages p join public.profiles pr on pr.id = p.owner_id and not pr.suspended
  where p.published and p.parent_id is null
    and ((p_slug is not null and p.slug = p_slug) or (p_domain is not null and p.custom_domain = lower(p_domain) and p.domain_verified))
  limit 1
$$;
revoke execute on function public.find_site_root(text, text) from anon, authenticated, public;

/* Halaman utama: subhalaman tidak bisa dibuka lewat slug internalnya (hindari konten ganda) */
create or replace function public.get_public_page(p_slug text default null, p_domain text default null)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; v_content jsonb; extra json;
begin
  perform public.run_due_schedules();
  pg := public.find_site_root(p_slug, p_domain);
  if pg.id is null then return null; end if;
  v_content := coalesce(pg.published_content, pg.content);
  extra := public.page_payload(pg.owner_id, v_content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', v_content),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', extra->'globals', 'collections', extra->'collections',
    'site', public.site_payload(pg.id)
  );
end $$;

create or replace function public.get_public_subpage(p_slug text, p_domain text, p_sub text)
returns json language plpgsql security definer set search_path = public as $$
declare r public.pages; pg public.pages; v_content jsonb; extra json;
begin
  perform public.run_due_schedules();
  r := public.find_site_root(p_slug, p_domain);
  if r.id is null then return null; end if;
  select * into pg from public.pages where parent_id = r.id and sub_path = lower(p_sub) and published;
  if pg.id is null then return null; end if;
  v_content := coalesce(pg.published_content, pg.content);
  extra := public.page_payload(pg.owner_id, v_content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', v_content, 'sub_path', pg.sub_path),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', extra->'globals', 'collections', extra->'collections',
    'site', public.site_payload(r.id)
  );
end $$;
grant execute on function public.get_public_subpage(text, text, text) to anon, authenticated;

/* Detail entri: hanya di bawah halaman utama */
create or replace function public.get_public_entry(p_slug text, p_domain text, p_collection text, p_entry text)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; c public.collections; e public.entries; v_content jsonb; extra json;
begin
  pg := public.find_site_root(p_slug, p_domain);
  if pg.id is null then return null; end if;
  select * into c from public.collections where owner_id = pg.owner_id and slug = p_collection;
  if c.id is null then return null; end if;
  select * into e from public.entries where collection_id = c.id and slug = p_entry and status = 'published';
  if e.id is null then return null; end if;
  v_content := coalesce(pg.published_content, pg.content);
  extra := public.page_payload(pg.owner_id, v_content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', v_content),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', extra->'globals',
    'collection', to_jsonb(c), 'entry', to_jsonb(e),
    'related', coalesce((select jsonb_agg(to_jsonb(x)) from (
      select * from public.entries where collection_id = c.id and status = 'published' and id <> e.id order by sort, created_at desc limit 3) x), '[]'::jsonb),
    'site', public.site_payload(pg.id)
  );
end $$;

/* Halaman daftar koleksi (mis. /blog): semua entri terbit, 12 per halaman, bisa dicari */
create or replace function public.get_public_collection(p_slug text, p_domain text, p_collection text, p_page int default 1, p_q text default null)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; c public.collections; v_content jsonb; extra json; v_total int; v_page int := greatest(coalesce(p_page, 1), 1);
  v_q text := nullif(btrim(coalesce(p_q, '')), '');
begin
  pg := public.find_site_root(p_slug, p_domain);
  if pg.id is null then return null; end if;
  select * into c from public.collections where owner_id = pg.owner_id and slug = p_collection;
  if c.id is null then return null; end if;
  select count(*) into v_total from public.entries e where e.collection_id = c.id and e.status = 'published'
    and (v_q is null or e.data::text ilike '%' || v_q || '%');
  v_content := coalesce(pg.published_content, pg.content);
  extra := public.page_payload(pg.owner_id, v_content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', v_content),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', extra->'globals',
    'collection', to_jsonb(c),
    'entries', coalesce((select jsonb_agg(to_jsonb(x)) from (
      select * from public.entries e where e.collection_id = c.id and e.status = 'published'
        and (v_q is null or e.data::text ilike '%' || v_q || '%')
      order by e.sort, e.created_at desc offset (v_page - 1) * 12 limit 12) x), '[]'::jsonb),
    'total', v_total, 'page_no', v_page, 'per_page', 12,
    'site', public.site_payload(pg.id)
  );
end $$;
grant execute on function public.get_public_collection(text, text, text, int, text) to anon, authenticated;

-- 4) Sitemap: semua alamat publik satu situs (halaman utama, subhalaman, entri koleksi); halaman noindex dilewati
create or replace function public.public_sitemap(p_slug text, p_domain text)
returns json language plpgsql stable security definer set search_path = public as $$
declare r public.pages;
begin
  r := public.find_site_root(p_slug, p_domain);
  if r.id is null then return null; end if;
  if coalesce((coalesce(r.published_content, r.content)->'seo'->>'noindex')::boolean, false) then
    return json_build_object('noindex', true, 'urls', '[]'::json);
  end if;
  return json_build_object('noindex', false, 'urls', (
    select coalesce(json_agg(u), '[]'::json) from (
      select '' as path, r.updated_at as lastmod
      union all
      select '/' || c.sub_path, c.updated_at from public.pages c
        where c.parent_id = r.id and c.published and not coalesce((coalesce(c.published_content, c.content)->'seo'->>'noindex')::boolean, false)
      union all
      select '/' || k.slug, max(e.updated_at) from public.collections k join public.entries e on e.collection_id = k.id and e.status = 'published'
        where k.owner_id = r.owner_id group by k.slug
      union all
      select '/' || k.slug || '/' || e.slug, e.updated_at from public.collections k join public.entries e on e.collection_id = k.id and e.status = 'published'
        where k.owner_id = r.owner_id
    ) u));
end $$;
grant execute on function public.public_sitemap(text, text) to anon, authenticated;

/* Sitemap aplikasi utama: halaman /p/slug yang bisa diindeks dan tidak memakai domain sendiri */
create or replace function public.platform_sitemap()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('slug', p.slug, 'lastmod', p.updated_at) order by p.updated_at desc), '[]'::json)
  from (select p.* from public.pages p join public.profiles pr on pr.id = p.owner_id and not pr.suspended
        where p.published and p.parent_id is null and not (p.custom_domain is not null and p.domain_verified)
          and not coalesce((coalesce(p.published_content, p.content)->'seo'->>'noindex')::boolean, false)
        order by p.updated_at desc limit 5000) p
$$;
grant execute on function public.platform_sitemap() to anon, authenticated;
