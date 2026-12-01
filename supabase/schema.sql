-- =========================================================
-- LandingKit v2 — skema Supabase (jalankan di SQL Editor)
-- Aman dijalankan ulang; juga meng-upgrade database v1.
-- =========================================================

create extension if not exists "pgcrypto";
-- Opsional, untuk webhook leads. Aktifkan di Database > Extensions bila perlu.
create extension if not exists "pg_net";

-- ---------- PROFILES ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  plan text not null default 'free',
  plan_until timestamptz,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists suspended boolean not null default false;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- ---------- PAKET (dikelola superadmin) ----------
create table if not exists public.plans (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,30}$'),
  name text not null,
  tagline text not null default '',
  price int not null default 0 check (price >= 0),
  yearly_months int not null default 10 check (yearly_months between 1 and 12),
  sort int not null default 0,
  highlight boolean not null default false,
  active boolean not null default true,
  pages int not null default 1 check (pages >= 0),
  collections int not null default 1 check (collections >= 0),
  entries int not null default 20 check (entries >= 0),
  versions int not null default 3 check (versions >= 1),
  badge boolean not null default true,
  custom_domain boolean not null default false,
  csv boolean not null default false,
  sources boolean not null default false,
  integrations boolean not null default false,
  custom_css boolean not null default false,
  schedule boolean not null default false,
  features text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- v7: promo per paket
alter table public.plans add column if not exists promo_price int check (promo_price >= 0);
alter table public.plans add column if not exists promo_label text not null default '';
alter table public.plans add column if not exists promo_until timestamptz;

insert into public.plans (id, name, tagline, price, sort, highlight, pages, collections, entries, versions, badge, custom_domain, csv, sources, integrations, custom_css, schedule, features) values
  ('free', 'Gratis', 'Untuk mencoba & usaha baru', 0, 0, false, 1, 1, 20, 3, true, false, false, false, false, false, false,
    array['1 landing page','Subdomain gratis','Form leads + CRM','Analitik dasar','1 koleksi konten (20 entri)','Riwayat 3 versi','Badge "Dibuat dengan LandingKit"']),
  ('pro', 'Pro', 'Untuk bisnis yang serius beriklan', 49000, 1, true, 5, 10, 500, 30, false, true, true, true, true, true, true,
    array['5 landing page','Tanpa badge','Domain sendiri','10 koleksi konten (500 entri)','Jadwal terbit & CSS kustom','Sumber trafik & klik tombol','Meta Pixel, GA4, webhook','Ekspor CSV','Riwayat 30 versi']),
  ('bisnis', 'Bisnis', 'Untuk agensi & multi-brand', 149000, 2, false, 25, 50, 5000, 30, false, true, true, true, true, true, true,
    array['25 landing page','Semua fitur Pro','50 koleksi (5.000 entri)','Cocok untuk agensi','Prioritas dukungan'])
on conflict (id) do nothing;

-- profil wajib menunjuk paket yang ada (ganti check lama v1–v4)
alter table public.profiles drop constraint if exists profiles_plan_check;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_plan_fkey') then
    alter table public.profiles add constraint profiles_plan_fkey foreign key (plan) references public.plans(id) on update cascade;
  end if;
end $$;

create or replace function public.effective_plan(uid uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when p.plan <> 'free' and p.plan_until is not null and p.plan_until < now() then 'free'
    else p.plan end
  from public.profiles p where p.id = uid
$$;

/** Fitur paket efektif milik pengguna */
create or replace function public.plan_has(uid uuid, feature text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select case feature
      when 'badge' then p.badge when 'custom_domain' then p.custom_domain when 'csv' then p.csv
      when 'sources' then p.sources when 'integrations' then p.integrations
      when 'custom_css' then p.custom_css when 'schedule' then p.schedule else false end
    from public.plans p where p.id = public.effective_plan(uid)
  ), feature = 'badge')
$$;

create or replace function public.plan_page_limit(plan text)
returns int language sql stable security definer set search_path = public as $$ select coalesce((select pages from public.plans where id = plan), 1) $$;
create or replace function public.plan_version_limit(plan text)
returns int language sql stable security definer set search_path = public as $$ select coalesce((select versions from public.plans where id = plan), 3) $$;
create or replace function public.plan_collection_limit(plan text)
returns int language sql stable security definer set search_path = public as $$ select coalesce((select collections from public.plans where id = plan), 1) $$;
create or replace function public.plan_entry_limit(plan text)
returns int language sql stable security definer set search_path = public as $$ select coalesce((select entries from public.plans where id = plan), 20) $$;

-- Paket "free" adalah paket cadangan: tidak boleh dihapus, dinonaktifkan, atau berbayar
create or replace function public.protect_plans()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.id = 'free' then raise exception 'Paket gratis (free) tidak bisa dihapus'; end if;
    if exists (select 1 from public.profiles where plan = old.id) then
      raise exception 'Paket masih dipakai pengguna. Nonaktifkan saja, atau pindahkan penggunanya dulu.';
    end if;
    if auth.uid() is not null then perform public.log_action('plan.delete', old.id); end if;
    return old;
  end if;
  if new.id = 'free' then new.price := 0; new.active := true; new.promo_price := null; end if;
  if new.promo_price is not null and new.promo_price >= new.price then new.promo_price := null; end if;
  if tg_op = 'UPDATE' and new.id <> old.id then raise exception 'ID paket tidak bisa diubah'; end if;
  new.updated_at := now();
  if auth.uid() is not null then
    perform public.log_action(case when tg_op = 'INSERT' then 'plan.create' else 'plan.update' end,
      new.id || ' · ' || new.name || ' · Rp' || new.price);
  end if;
  return new;
end $$;

alter table public.plans enable row level security;
drop policy if exists "semua baca paket" on public.plans;
create policy "semua baca paket" on public.plans for select using (true);
drop policy if exists "admin kelola paket" on public.plans;
create policy "admin kelola paket" on public.plans for all using (public.is_admin()) with check (public.is_admin());

-- Tanda "tepercaya" per transaksi: hanya dipasang oleh fungsi resmi (aktivasi paket, hitung kunjungan).
-- Tidak bisa diset pengguna lewat API karena PostgREST tidak membuka set_config.
create or replace function public.lk_trusted()
returns boolean language sql stable as $$ select coalesce(current_setting('lk.trusted', true), '') = '1' $$;

create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() kosong = SQL Editor / service role: boleh mengubah apa pun
  if auth.uid() is not null and not public.is_admin() and not public.lk_trusted() then
    new.plan := old.plan;
    new.plan_until := old.plan_until;
    new.is_admin := old.is_admin;
    new.suspended := old.suspended;
    new.email := old.email;
  end if;
  return new;
end $$;

drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles
for each row execute function public.protect_profile_fields();

alter table public.profiles enable row level security;
drop policy if exists "profil sendiri" on public.profiles;
create policy "profil sendiri" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "ubah profil" on public.profiles;
create policy "ubah profil" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- ---------- AUDIT LOG ----------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text not null default '',
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
drop policy if exists "admin baca audit" on public.audit_logs;
create policy "admin baca audit" on public.audit_logs for select using (public.is_admin());

create or replace function public.log_action(p_action text, p_detail text)
returns void language sql security definer set search_path = public as $$
  insert into public.audit_logs (actor_id, actor_email, action, detail)
  values (auth.uid(), coalesce((select email from public.profiles where id = auth.uid()), 'sistem'), p_action, p_detail)
$$;

drop trigger if exists plans_protect on public.plans;
create trigger plans_protect before insert or update or delete on public.plans
for each row execute function public.protect_plans();

-- ---------- PLATFORM SETTINGS ----------
create table if not exists public.platform_settings (
  id int primary key default 1 check (id = 1),
  announcement text not null default ''
);
insert into public.platform_settings (id) values (1) on conflict do nothing;
alter table public.platform_settings enable row level security;
drop policy if exists "semua baca setting" on public.platform_settings;
create policy "semua baca setting" on public.platform_settings for select using (true);
drop policy if exists "admin ubah setting" on public.platform_settings;
create policy "admin ubah setting" on public.platform_settings for update using (public.is_admin());

-- ---------- PAGES ----------
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Halaman baru',
  slug text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])?$'),
  content jsonb not null default '{}'::jsonb,
  published boolean not null default false,
  custom_domain text unique,
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.pages add column if not exists webhook_url text;
alter table public.pages add column if not exists published_content jsonb;
alter table public.pages add column if not exists published_at timestamptz;
alter table public.pages add column if not exists scheduled_content jsonb;
alter table public.pages add column if not exists scheduled_at timestamptz;
alter table public.pages add column if not exists preview_token uuid not null default gen_random_uuid();
-- migrasi v2: halaman yang sudah terbit memakai content sebagai versi publik
update public.pages set published_content = content, published_at = updated_at where published and published_content is null;
create index if not exists pages_owner_idx on public.pages(owner_id);

create or replace function public.check_page_rules()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  plan text := public.effective_plan(new.owner_id);
  cnt int;
begin
  if new.slug in ('www','app','admin','api','dashboard','login','mail','p') then
    raise exception 'Slug "%" tidak tersedia', new.slug;
  end if;
  if tg_op = 'INSERT' then
    select count(*) into cnt from public.pages where owner_id = new.owner_id;
    if cnt >= public.plan_page_limit(plan) then
      raise exception 'Batas halaman paket Anda sudah tercapai. Silakan upgrade.';
    end if;
  end if;
  if new.custom_domain = '' then new.custom_domain := null; end if;
  if new.webhook_url = '' then new.webhook_url := null; end if;
  if new.custom_domain is not null and not public.plan_has(new.owner_id, 'custom_domain') then
    raise exception 'Domain sendiri tidak tersedia di paket Anda. Silakan upgrade.';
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

drop trigger if exists page_rules on public.pages;
create trigger page_rules before insert or update on public.pages
for each row execute function public.check_page_rules();

alter table public.pages enable row level security;
drop policy if exists "pemilik kelola halaman" on public.pages;
create policy "pemilik kelola halaman" on public.pages for all
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

-- (get_public_page didefinisikan di bagian CMS v3 di bawah)

-- ---------- PAGE VERSIONS ----------
create table if not exists public.page_versions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  label text not null default '',
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists versions_page_idx on public.page_versions(page_id, created_at desc);
alter table public.page_versions enable row level security;
drop policy if exists "pemilik versi" on public.page_versions;
create policy "pemilik versi" on public.page_versions for all
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid());

create or replace function public.trim_versions()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.page_versions where id in (
    select id from public.page_versions where page_id = new.page_id
    order by created_at desc offset public.plan_version_limit(public.effective_plan(new.owner_id))
  );
  return null;
end $$;
drop trigger if exists versions_trim on public.page_versions;
create trigger versions_trim after insert on public.page_versions
for each row execute function public.trim_versions();

-- ---------- EVENTS (analitik) ----------
create table if not exists public.events (
  id bigint generated always as identity primary key,
  page_id uuid not null references public.pages(id) on delete cascade,
  owner_id uuid not null,
  type text not null check (type in ('view','click','lead')),
  source text not null default 'langsung',
  label text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists events_page_idx on public.events(page_id, created_at desc);
create index if not exists events_owner_idx on public.events(owner_id, created_at desc);
alter table public.events enable row level security;
drop policy if exists "pemilik baca events" on public.events;
create policy "pemilik baca events" on public.events for select using (owner_id = auth.uid() or public.is_admin());

create or replace function public.track_event(p_page uuid, p_type text, p_source text default '', p_label text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if p_type not in ('view','click') then return; end if;
  select owner_id into v_owner from public.pages where id = p_page and published;
  if v_owner is null then return; end if;
  insert into public.events (page_id, owner_id, type, source, label)
  values (p_page, v_owner, p_type, left(coalesce(nullif(p_source, ''), 'langsung'), 80), left(coalesce(p_label, ''), 80));
  if p_type = 'view' then
    perform set_config('lk.trusted', '1', true);
    update public.pages set views = views + 1 where id = p_page;
    perform set_config('lk.trusted', '', true);
  end if;
end $$;

-- kompatibel v1
create or replace function public.increment_view(p_page uuid)
returns void language sql security definer set search_path = public as $$
  select public.track_event(p_page, 'view', '', '')
$$;

-- ---------- LEADS (CRM) ----------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.leads add column if not exists status text not null default 'baru';
alter table public.leads add column if not exists notes text not null default '';
alter table public.leads add column if not exists source text not null default 'langsung';
create index if not exists leads_owner_idx on public.leads(owner_id, created_at desc);

alter table public.leads enable row level security;
drop policy if exists "pemilik lihat leads" on public.leads;
create policy "pemilik lihat leads" on public.leads for select using (owner_id = auth.uid() or public.is_admin());
drop policy if exists "pemilik ubah leads" on public.leads;
create policy "pemilik ubah leads" on public.leads for update using (owner_id = auth.uid());
drop policy if exists "pemilik hapus leads" on public.leads;
create policy "pemilik hapus leads" on public.leads for delete using (owner_id = auth.uid() or public.is_admin());

drop function if exists public.submit_lead(uuid, jsonb);
create or replace function public.submit_lead(p_page uuid, p_data jsonb, p_source text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid; v_hook text; v_title text; v_recent int;
begin
  if length(p_data::text) > 5000 then raise exception 'Data terlalu besar'; end if;
  select owner_id, webhook_url, title into v_owner, v_hook, v_title from public.pages where id = p_page and published;
  if v_owner is null then raise exception 'Halaman tidak ditemukan'; end if;
  -- anti-banjir sederhana: maks 30 lead per halaman per 10 menit
  select count(*) into v_recent from public.leads where page_id = p_page and created_at > now() - interval '10 minutes';
  if v_recent >= 30 then raise exception 'Terlalu banyak kiriman, coba lagi nanti.'; end if;

  insert into public.leads (page_id, owner_id, data, source)
  values (p_page, v_owner, p_data, left(coalesce(nullif(p_source, ''), 'langsung'), 80));
  insert into public.events (page_id, owner_id, type, source)
  values (p_page, v_owner, 'lead', left(coalesce(nullif(p_source, ''), 'langsung'), 80));

  if v_hook is not null and public.plan_has(v_owner, 'integrations') then
    begin
      perform net.http_post(
        url := v_hook,
        body := jsonb_build_object('event', 'lead.created', 'page', v_title, 'page_id', p_page, 'source', p_source, 'data', p_data, 'created_at', now()),
        headers := '{"Content-Type":"application/json"}'::jsonb
      );
    exception when others then null; -- pg_net tidak aktif: abaikan
    end;
  end if;
end $$;

-- ---------- UCAPAN & DOA TAMU (undangan) ----------
create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  message text not null check (char_length(message) between 1 and 400),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists wishes_page_idx on public.wishes(page_id, created_at desc);
alter table public.wishes enable row level security;
drop policy if exists "pemilik lihat wishes" on public.wishes;
create policy "pemilik lihat wishes" on public.wishes for select using (owner_id = auth.uid() or public.is_admin());
drop policy if exists "pemilik ubah wishes" on public.wishes;
create policy "pemilik ubah wishes" on public.wishes for update using (owner_id = auth.uid());
drop policy if exists "pemilik hapus wishes" on public.wishes;
create policy "pemilik hapus wishes" on public.wishes for delete using (owner_id = auth.uid() or public.is_admin());

create or replace function public.submit_wish(p_page uuid, p_name text, p_message text)
returns void language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_recent int;
begin
  p_name := btrim(coalesce(p_name, '')); p_message := btrim(coalesce(p_message, ''));
  if p_name = '' or p_message = '' then raise exception 'Nama dan ucapan wajib diisi'; end if;
  select owner_id into v_owner from public.pages where id = p_page and published;
  if v_owner is null then raise exception 'Halaman tidak ditemukan'; end if;
  select count(*) into v_recent from public.wishes where page_id = p_page and created_at > now() - interval '10 minutes';
  if v_recent >= 40 then raise exception 'Terlalu banyak kiriman, coba lagi nanti.'; end if;
  insert into public.wishes (page_id, owner_id, name, message) values (p_page, v_owner, left(p_name, 60), left(p_message, 400));
end $$;

create or replace function public.list_wishes(p_page uuid, p_limit int default 50)
returns table (id uuid, name text, message text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select w.id, w.name, w.message, w.created_at from public.wishes w
  join public.pages p on p.id = w.page_id
  where w.page_id = p_page and p.published and not w.hidden
  order by w.created_at desc limit least(greatest(coalesce(p_limit, 50), 1), 100)
$$;

-- ---------- INVOICES ----------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  email text not null,
  plan text not null references public.plans(id) on update cascade,
  months int not null check (months in (1, 12)),
  amount int not null,
  status text not null default 'unpaid' check (status in ('unpaid','paid','cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
-- v6: pembayaran lewat payment gateway (Midtrans)
alter table public.invoices add column if not exists gateway text not null default 'manual';
alter table public.invoices add column if not exists payment_url text;
alter table public.invoices add column if not exists gateway_status text;
alter table public.invoices add column if not exists gateway_payload jsonb;
-- v7: voucher
alter table public.invoices add column if not exists subtotal int;
alter table public.invoices add column if not exists discount int not null default 0;
alter table public.invoices add column if not exists voucher_code text;
alter table public.invoices drop constraint if exists invoices_plan_check;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'invoices_plan_fkey') then
    alter table public.invoices add constraint invoices_plan_fkey foreign key (plan) references public.plans(id) on update cascade;
  end if;
end $$;
alter table public.invoices enable row level security;
drop policy if exists "lihat invoice" on public.invoices;
create policy "lihat invoice" on public.invoices for select using (user_id = auth.uid() or public.is_admin());

-- Harga dihitung di server (tidak bisa dimanipulasi klien) + kode unik 1–999
-- ---------- PROMO & VOUCHER ----------
/* Harga bulanan yang berlaku sekarang (promo aktif atau harga normal) */
create or replace function public.plan_current_price(pl public.plans)
returns int language sql stable as $$
  select case when pl.promo_price is not null and pl.promo_price < pl.price
              and (pl.promo_until is null or pl.promo_until > now())
         then pl.promo_price else pl.price end
$$;

create table if not exists public.vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9_-]{2,29}$'),
  description text not null default '',
  kind text not null default 'percent' check (kind in ('percent', 'fixed')),
  value int not null check (value > 0),
  max_discount int check (max_discount > 0),
  plans text[] not null default '{}',          -- kosong = semua paket berbayar
  period text not null default 'any' check (period in ('any', 'monthly', 'yearly')),
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses int check (max_uses > 0),           -- kosong = tanpa batas
  per_user int not null default 1 check (per_user > 0),
  new_customers_only boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100)
);
alter table public.vouchers enable row level security;
drop policy if exists "admin kelola voucher" on public.vouchers;
create policy "admin kelola voucher" on public.vouchers for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.log_voucher_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    perform public.log_action('voucher.' || lower(tg_op), coalesce(new.code, old.code));
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists vouchers_log on public.vouchers;
create trigger vouchers_log after insert or update or delete on public.vouchers
for each row execute function public.log_voucher_change();

/* Hitung harga + potongan voucher untuk pengguna tertentu (dipakai check_voucher & create_invoice) */
create or replace function public.voucher_quote(p_code text, p_plan text, p_months int, p_user uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  pl public.plans; v public.vouchers; v_code text := upper(trim(coalesce(p_code, '')));
  base int; normal int; disc int := 0; used int;
begin
  select * into pl from public.plans where id = p_plan and active and price > 0;
  if pl.id is null or p_months not in (1, 12) then return json_build_object('ok', false, 'message', 'Paket tidak tersedia'); end if;
  base := public.plan_current_price(pl) * (case when p_months = 12 then pl.yearly_months else 1 end);
  normal := pl.price * (case when p_months = 12 then pl.yearly_months else 1 end);
  if v_code = '' then
    return json_build_object('ok', true, 'normal', normal, 'subtotal', base, 'discount', 0, 'total', base);
  end if;
  select * into v from public.vouchers where code = v_code;
  if v.id is null or not v.active then return json_build_object('ok', false, 'message', 'Kode promo tidak ditemukan'); end if;
  if v.starts_at is not null and v.starts_at > now() then return json_build_object('ok', false, 'message', 'Kode promo belum berlaku'); end if;
  if v.ends_at is not null and v.ends_at < now() then return json_build_object('ok', false, 'message', 'Kode promo sudah berakhir'); end if;
  if cardinality(v.plans) > 0 and not (p_plan = any (v.plans)) then
    return json_build_object('ok', false, 'message', 'Kode promo tidak berlaku untuk paket ' || pl.name);
  end if;
  if v.period = 'monthly' and p_months <> 1 then return json_build_object('ok', false, 'message', 'Kode promo hanya untuk langganan bulanan'); end if;
  if v.period = 'yearly' and p_months <> 12 then return json_build_object('ok', false, 'message', 'Kode promo hanya untuk langganan tahunan'); end if;
  if v.max_uses is not null then
    select count(*) into used from public.invoices i where i.voucher_code = v.code and i.status in ('unpaid', 'paid');
    if used >= v.max_uses then return json_build_object('ok', false, 'message', 'Kuota kode promo sudah habis'); end if;
  end if;
  if p_user is not null then
    select count(*) into used from public.invoices i where i.voucher_code = v.code and i.user_id = p_user and i.status in ('unpaid', 'paid');
    if used >= v.per_user then return json_build_object('ok', false, 'message', 'Kode promo sudah Anda gunakan'); end if;
    if v.new_customers_only and exists (select 1 from public.invoices i where i.user_id = p_user and i.status = 'paid') then
      return json_build_object('ok', false, 'message', 'Kode promo khusus pelanggan baru');
    end if;
  end if;
  if v.kind = 'percent' then
    disc := floor(base * v.value / 100.0)::int;
    if v.max_discount is not null then disc := least(disc, v.max_discount); end if;
  else
    disc := v.value;
  end if;
  disc := least(disc, base);
  return json_build_object('ok', true, 'code', v.code, 'label', v.description,
    'normal', normal, 'subtotal', base, 'discount', disc, 'total', base - disc);
end $$;

/* Pratinjau kode promo dari halaman tagihan */
create or replace function public.check_voucher(p_code text, p_plan text, p_months int)
returns json language sql stable security definer set search_path = public as $$
  select public.voucher_quote(p_code, p_plan, p_months, auth.uid())
$$;

drop function if exists public.create_invoice(text, int);
drop function if exists public.create_invoice(text, int, text);
-- p_gateway: 'manual' (transfer + kode unik) atau 'midtrans' (nominal pas). p_voucher: kode promo (opsional)
create or replace function public.create_invoice(p_plan text, p_months int, p_gateway text default 'manual', p_voucher text default null)
returns json language plpgsql security definer set search_path = public as $$
declare
  q json; total int; inv public.invoices;
begin
  if auth.uid() is null or p_gateway not in ('manual', 'midtrans') then raise exception 'Paket tidak tersedia'; end if;
  if exists (select 1 from public.invoices where user_id = auth.uid() and status = 'unpaid') then
    raise exception 'Masih ada tagihan yang belum dibayar.';
  end if;
  q := public.voucher_quote(p_voucher, p_plan, p_months, auth.uid());
  if not (q->>'ok')::boolean then raise exception '%', q->>'message'; end if;
  total := (q->>'total')::int;
  if p_gateway = 'manual' and total > 0 then total := total + (floor(random() * 999) + 1)::int; end if;
  insert into public.invoices (number, user_id, email, plan, months, amount, gateway, subtotal, discount, voucher_code)
  values ('INV-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(random()::text), 1, 6)),
          auth.uid(), (select email from public.profiles where id = auth.uid()), p_plan, p_months, total, p_gateway,
          (q->>'subtotal')::int, (q->>'discount')::int, q->>'code')
  returning * into inv;
  -- voucher 100%: langsung lunas & paket aktif
  if total = 0 then
    update public.invoices set status = 'paid', paid_at = now() where id = inv.id returning * into inv;
    perform public.activate_invoice_plan(inv);
    perform public.log_action('invoice.paid', inv.number || ' · ' || inv.email || ' · voucher ' || coalesce(inv.voucher_code, ''));
  end if;
  return to_json(inv);
end $$;

-- Aktifkan / perpanjang paket dari tagihan yang lunas
drop function if exists public.activate_invoice_plan(public.invoices);
create or replace function public.activate_invoice_plan(r public.invoices)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('lk.trusted', '1', true);
  -- perpanjang bila paket sama & masih aktif; paket berbeda dihitung mulai sekarang
  update public.profiles set plan = r.plan,
    plan_until = case when plan = r.plan and plan_until > now() then plan_until else now() end
                 + make_interval(days => 30 * r.months)
  where id = r.user_id;
  perform set_config('lk.trusted', '', true);
end $$;

-- Dipanggil Edge Function webhook (service role) setelah notifikasi Midtrans terverifikasi
create or replace function public.gateway_settle(p_number text, p_status text, p_fraud text, p_amount numeric, p_payload jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare r public.invoices;
begin
  select * into r from public.invoices where number = p_number for update;
  if r.id is null then return 'not_found'; end if;
  update public.invoices set gateway_status = p_status, gateway_payload = p_payload where id = r.id;
  if p_status = 'settlement' or (p_status = 'capture' and coalesce(p_fraud, 'accept') = 'accept') then
    if r.status = 'paid' then return 'already_paid'; end if;
    if p_amount <> r.amount then
      perform public.log_action('invoice.amount_mismatch', r.number || ' · tagihan ' || r.amount || ' · dibayar ' || p_amount);
      return 'amount_mismatch';
    end if;
    -- uang sudah diterima: tetap aktifkan walau tagihan sempat dibatalkan
    update public.invoices set status = 'paid', paid_at = now() where id = r.id;
    perform public.activate_invoice_plan(r);
    perform public.log_action('invoice.paid', r.number || ' · ' || r.email || ' · midtrans');
    return 'paid';
  elsif p_status in ('deny', 'cancel', 'expire', 'failure') and r.status = 'unpaid' then
    update public.invoices set status = 'cancelled' where id = r.id;
    return 'cancelled';
  end if;
  return 'ignored';
end $$;

-- Simpan URL halaman bayar Midtrans (dipanggil Edge Function, service role)
create or replace function public.gateway_attach(p_invoice uuid, p_url text)
returns void language sql security definer set search_path = public as $$
  update public.invoices set payment_url = p_url where id = p_invoice
$$;

create or replace function public.cancel_my_invoice(p_invoice uuid)
returns void language sql security definer set search_path = public as $$
  update public.invoices set status = 'cancelled' where id = p_invoice and user_id = auth.uid() and status = 'unpaid'
$$;

create or replace function public.mark_invoice(p_invoice uuid, p_paid boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r public.invoices;
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  select * into r from public.invoices where id = p_invoice and status = 'unpaid';
  if r.id is null then raise exception 'Tagihan tidak ditemukan / sudah diproses'; end if;
  update public.invoices set status = case when p_paid then 'paid' else 'cancelled' end,
    paid_at = case when p_paid then now() end where id = p_invoice;
  if p_paid then perform public.activate_invoice_plan(r); end if;
  perform public.log_action(case when p_paid then 'invoice.paid' else 'invoice.cancelled' end, r.number || ' · ' || r.email);
end $$;

create or replace function public.admin_set_plan(p_user uuid, p_plan text, p_days int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  update public.profiles set plan = p_plan,
    plan_until = case when p_plan = 'free' then null else now() + make_interval(days => p_days) end
  where id = p_user;
  perform public.log_action('user.plan', (select email from public.profiles where id = p_user) || ' → ' || p_plan);
end $$;

create or replace function public.admin_set_suspended(p_user uuid, p_value boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  update public.profiles set suspended = p_value where id = p_user;
  perform public.log_action(case when p_value then 'user.suspend' else 'user.unsuspend' end, (select email from public.profiles where id = p_user));
end $$;

create or replace function public.admin_set_announcement(p_text text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  update public.platform_settings set announcement = left(p_text, 500) where id = 1;
  perform public.log_action('settings.announcement', left(p_text, 120));
end $$;

-- ---------- STORAGE (upload gambar) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists "media baca publik" on storage.objects;
create policy "media baca publik" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media unggah sendiri" on storage.objects;
create policy "media unggah sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "media hapus sendiri" on storage.objects;
create policy "media hapus sendiri" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- GRANTS ----------
grant execute on function public.track_event(uuid, text, text, text) to anon, authenticated;
grant execute on function public.increment_view(uuid) to anon, authenticated;
grant execute on function public.submit_lead(uuid, jsonb, text) to anon, authenticated;
grant execute on function public.submit_wish(uuid, text, text) to anon, authenticated;
grant execute on function public.list_wishes(uuid, int) to anon, authenticated;
revoke execute on function public.log_action(text, text) from anon, authenticated, public;
revoke execute on function public.gateway_settle(text, text, text, numeric, jsonb) from anon, authenticated, public;
revoke execute on function public.gateway_attach(uuid, text) from anon, authenticated, public;
revoke execute on function public.activate_invoice_plan(public.invoices) from anon, authenticated, public;
revoke execute on function public.voucher_quote(text, text, int, uuid) from anon, authenticated, public;
revoke execute on function public.check_voucher(text, text, int) from anon, public;
grant execute on function public.check_voucher(text, text, int) to authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.gateway_settle(text, text, text, numeric, jsonb) to service_role;
    grant execute on function public.gateway_attach(uuid, text) to service_role;
  end if;
end $$;

-- =========================================================
-- CMS v3
-- =========================================================

-- ---------- PUBLISH / JADWAL ----------
create or replace function public.publish_page(p_page uuid)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages;
begin
  update public.pages set published = true, published_content = content, published_at = now(),
    scheduled_content = null, scheduled_at = null
  where id = p_page and (owner_id = auth.uid() or public.is_admin())
  returning * into pg;
  if pg.id is null then raise exception 'Halaman tidak ditemukan'; end if;
  insert into public.page_versions (page_id, owner_id, title, label, content) values (pg.id, pg.owner_id, pg.title, 'Diterbitkan', pg.content);
  return to_json(pg);
end $$;

create or replace function public.schedule_page(p_page uuid, p_at timestamptz)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages;
begin
  if p_at is not null and p_at <= now() then raise exception 'Waktu jadwal harus di masa depan'; end if;
  update public.pages set scheduled_content = case when p_at is null then null else content end, scheduled_at = p_at
  where id = p_page and (owner_id = auth.uid() or public.is_admin())
  returning * into pg;
  if pg.id is null then raise exception 'Halaman tidak ditemukan'; end if;
  return to_json(pg);
end $$;

create or replace function public.unpublish_page(p_page uuid)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages;
begin
  update public.pages set published = false, scheduled_content = null, scheduled_at = null
  where id = p_page and (owner_id = auth.uid() or public.is_admin()) returning * into pg;
  if pg.id is null then raise exception 'Halaman tidak ditemukan'; end if;
  return to_json(pg);
end $$;

-- Jalankan jadwal yang sudah jatuh tempo (dipanggil otomatis saat halaman dibuka;
-- opsional juga lewat pg_cron: select cron.schedule('lk-jadwal','* * * * *','select public.run_due_schedules()');)
create or replace function public.run_due_schedules()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with due as (
    update public.pages set published = true, published_content = scheduled_content, published_at = scheduled_at,
      scheduled_content = null, scheduled_at = null
    where scheduled_at is not null and scheduled_at <= now() returning id, owner_id, title, published_content
  ), v as (
    insert into public.page_versions (page_id, owner_id, title, label, content)
    select id, owner_id, title, 'Terbit terjadwal', published_content from due returning 1
  ) select count(*) into n from v;
  return n;
end $$;

-- ---------- BAGIAN GLOBAL ----------
create table if not exists public.global_sections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  block jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.global_sections enable row level security;
drop policy if exists "pemilik global" on public.global_sections;
create policy "pemilik global" on public.global_sections for all
  using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid());

-- ---------- PUSTAKA MEDIA ----------
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  url text not null,
  path text not null default '',
  name text not null default '',
  size int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists media_owner_idx on public.media(owner_id, created_at desc);
alter table public.media enable row level security;
drop policy if exists "pemilik media" on public.media;
create policy "pemilik media" on public.media for all
  using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid());

-- ---------- KOLEKSI & ENTRI ----------
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  slug text not null check (slug ~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$'),
  fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (owner_id, slug)
);
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]([a-z0-9-]{0,78}[a-z0-9])?$'),
  data jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (collection_id, slug)
);
create index if not exists entries_col_idx on public.entries(collection_id, sort);

create or replace function public.check_collection_limits()
returns trigger language plpgsql security definer set search_path = public as $$
declare plan text := public.effective_plan(new.owner_id); cnt int;
begin
  if tg_table_name = 'collections' then
    select count(*) into cnt from public.collections where owner_id = new.owner_id;
    if cnt >= public.plan_collection_limit(plan) then raise exception 'Batas koleksi paket Anda sudah tercapai. Silakan upgrade.'; end if;
  else
    select count(*) into cnt from public.entries where owner_id = new.owner_id;
    if cnt >= public.plan_entry_limit(plan) then raise exception 'Batas entri paket Anda sudah tercapai. Silakan upgrade.'; end if;
  end if;
  return new;
end $$;
drop trigger if exists collections_limit on public.collections;
create trigger collections_limit before insert on public.collections for each row execute function public.check_collection_limits();
drop trigger if exists entries_limit on public.entries;
create trigger entries_limit before insert on public.entries for each row execute function public.check_collection_limits();

alter table public.collections enable row level security;
drop policy if exists "pemilik koleksi" on public.collections;
create policy "pemilik koleksi" on public.collections for all
  using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid());
alter table public.entries enable row level security;
drop policy if exists "pemilik entri" on public.entries;
create policy "pemilik entri" on public.entries for all
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() and exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = auth.uid()));

-- ---------- DATA PUBLIK ----------
-- Lengkapi konten: bagian global + koleksi yang dipakai blok
create or replace function public.page_payload(p_owner uuid, p_content jsonb)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'globals', coalesce((
      select jsonb_object_agg(g.id::text, g.block) from public.global_sections g
      where g.owner_id = p_owner and g.id::text in (select b->>'globalId' from jsonb_array_elements(coalesce(p_content->'blocks','[]')) b)
    ), '{}'::jsonb),
    'collections', coalesce((
      select jsonb_object_agg(c.id::text, jsonb_build_object(
        'collection', to_jsonb(c),
        'entries', coalesce((select jsonb_agg(to_jsonb(e) order by e.sort, e.created_at desc) from public.entries e where e.collection_id = c.id and e.status = 'published'), '[]'::jsonb)
      )) from public.collections c
      where c.owner_id = p_owner and c.id::text in (
        select b->'props'->>'collection' from jsonb_array_elements(coalesce(p_content->'blocks','[]')) b
        union select g.block->'props'->>'collection' from public.global_sections g
          where g.owner_id = p_owner and g.id::text in (select b->>'globalId' from jsonb_array_elements(coalesce(p_content->'blocks','[]')) b)
      )
    ), '{}'::jsonb)
  )
$$;

create or replace function public.get_public_page(p_slug text default null, p_domain text default null)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; v_content jsonb; extra json;
begin
  perform public.run_due_schedules();
  select p.* into pg from public.pages p join public.profiles pr on pr.id = p.owner_id and not pr.suspended
  where p.published and ((p_slug is not null and p.slug = p_slug) or (p_domain is not null and p.custom_domain = p_domain)) limit 1;
  if pg.id is null then return null; end if;
  v_content := coalesce(pg.published_content, pg.content);
  extra := public.page_payload(pg.owner_id, v_content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', v_content),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', extra->'globals', 'collections', extra->'collections'
  );
end $$;

-- Pratinjau draf lewat tautan rahasia (tidak perlu login)
create or replace function public.get_preview_page(p_slug text, p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare pg public.pages; extra json;
begin
  select * into pg from public.pages where slug = p_slug and preview_token = p_token;
  if pg.id is null then return null; end if;
  extra := public.page_payload(pg.owner_id, pg.content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', pg.content),
    'show_badge', false, 'preview', true,
    'globals', extra->'globals', 'collections', extra->'collections'
  );
end $$;

-- Halaman detail entri: /<slug-halaman>/<slug-koleksi>/<slug-entri>
create or replace function public.get_public_entry(p_slug text, p_domain text, p_collection text, p_entry text)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; c public.collections; e public.entries; v_content jsonb; extra json;
begin
  select p.* into pg from public.pages p join public.profiles pr on pr.id = p.owner_id and not pr.suspended
  where p.published and ((p_slug is not null and p.slug = p_slug) or (p_domain is not null and p.custom_domain = p_domain)) limit 1;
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
      select * from public.entries where collection_id = c.id and status = 'published' and id <> e.id order by sort, created_at desc limit 3) x), '[]'::jsonb)
  );
end $$;

grant execute on function public.get_public_page(text, text) to anon, authenticated;
grant execute on function public.get_preview_page(text, uuid) to anon, authenticated;
grant execute on function public.get_public_entry(text, text, text, text) to anon, authenticated;
revoke execute on function public.run_due_schedules() from anon, authenticated, public;
revoke execute on function public.page_payload(uuid, jsonb) from anon, authenticated, public;

-- Tabel lama v1 (tidak dipakai lagi di v2):
-- drop table if exists public.upgrade_requests;

-- Jadikan akun Anda superadmin (ganti email):
-- update public.profiles set is_admin = true where email = 'anda@email.com';
