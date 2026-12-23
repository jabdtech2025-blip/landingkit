-- =========================================================
-- LandingKit v8 — "maraton A–D"
-- Jalankan SETELAH schema.sql (aman dijalankan ulang).
-- Isi: verifikasi domain, slug terlarang, perbaikan tagihan, masa coba, paket sekali bayar,
--      identitas merek & notifikasi, template pribadi, tim/ruang kerja, laporan penyalahgunaan,
--      antrean notifikasi lead, kuota AI.
-- =========================================================

-- ---------- PENGATURAN PLATFORM ----------
alter table public.platform_settings add column if not exists trial_days int not null default 14 check (trial_days between 0 and 60);
alter table public.platform_settings add column if not exists trial_plan text not null default 'pro';

-- Rahasia platform: TIDAK bisa dibaca pengguna mana pun (tanpa policy), hanya fungsi security definer & service role
create table if not exists public.platform_secrets (
  id int primary key default 1 check (id = 1),
  notify_url text,      -- URL Edge Function notify-lead, mis. https://<ref>.supabase.co/functions/v1/notify-lead
  notify_secret text    -- sama dengan env NOTIFY_SECRET di Edge Function
);
insert into public.platform_secrets (id) values (1) on conflict do nothing;
alter table public.platform_secrets enable row level security;

create or replace function public.admin_save_settings(p_patch jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  update public.platform_settings set
    trial_days = coalesce((p_patch->>'trial_days')::int, trial_days),
    trial_plan = coalesce(p_patch->>'trial_plan', trial_plan),
    announcement = coalesce(left(p_patch->>'announcement', 500), announcement)
  where id = 1;
  perform public.log_action('settings.update', left(p_patch::text, 200));
end $$;

-- ---------- PAKET: tim & sekali bayar ----------
alter table public.plans add column if not exists team_seats int not null default 0 check (team_seats >= 0);
alter table public.plans add column if not exists billing text not null default 'monthly' check (billing in ('monthly', 'once'));
alter table public.plans add column if not exists once_days int not null default 180 check (once_days between 1 and 3650);
update public.plans set team_seats = 1 where id = 'pro' and team_seats = 0;
update public.plans set team_seats = 5 where id = 'bisnis' and team_seats = 0;
insert into public.plans (id, name, tagline, price, sort, highlight, pages, collections, entries, versions, badge, custom_domain, csv, sources, integrations, custom_css, schedule, features, billing, once_days)
values ('undangan', 'Undangan', 'Bayar sekali per acara', 79000, 3, false, 1, 1, 20, 10, false, false, true, false, false, false, true,
  array['1 undangan digital premium','Aktif 6 bulan, bayar sekali','Tanpa badge','Ucapan & doa tamu tanpa batas','Link tamu massal WhatsApp','Ekspor CSV ucapan & RSVP'], 'once', 180)
on conflict (id) do nothing;

/* Harga & voucher: paket sekali bayar tidak punya harga tahunan */
create or replace function public.voucher_quote(p_code text, p_plan text, p_months int, p_user uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  pl public.plans; v public.vouchers; v_code text := upper(trim(coalesce(p_code, '')));
  base int; normal int; disc int := 0; used int; mult int;
begin
  select * into pl from public.plans where id = p_plan and active and price > 0;
  if pl.id is null or p_months not in (1, 12) then return json_build_object('ok', false, 'message', 'Paket tidak tersedia'); end if;
  if pl.billing = 'once' and p_months <> 1 then return json_build_object('ok', false, 'message', 'Paket ini dibayar sekali'); end if;
  mult := case when p_months = 12 then pl.yearly_months else 1 end;
  base := public.plan_current_price(pl) * mult;
  normal := pl.price * mult;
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

/* Aktivasi paket: sekali bayar = once_days hari; langganan = 30 hari × bulan */
create or replace function public.activate_invoice_plan(r public.invoices)
returns void language plpgsql security definer set search_path = public as $$
declare v_days int;
begin
  select case when billing = 'once' then once_days else 30 * r.months end into v_days from public.plans where id = r.plan;
  perform set_config('lk.trusted', '1', true);
  update public.profiles set plan = r.plan,
    plan_until = case when plan = r.plan and plan_until > now() then plan_until else now() end
                 + make_interval(days => coalesce(v_days, 30 * r.months))
  where id = r.user_id;
  perform set_config('lk.trusted', '', true);
end $$;

/* Admin boleh menandai LUNAS tagihan yang sempat dibatalkan (uang transfer sudah diterima) */
create or replace function public.mark_invoice(p_invoice uuid, p_paid boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r public.invoices;
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  select * into r from public.invoices where id = p_invoice
    and (status = 'unpaid' or (p_paid and status = 'cancelled'));
  if r.id is null then raise exception 'Tagihan tidak ditemukan / sudah diproses'; end if;
  update public.invoices set status = case when p_paid then 'paid' else 'cancelled' end,
    paid_at = case when p_paid then now() end where id = p_invoice;
  if p_paid then perform public.activate_invoice_plan(r); end if;
  perform public.log_action(case when p_paid then 'invoice.paid' else 'invoice.cancelled' end,
    r.number || ' · ' || r.email || case when r.status = 'cancelled' then ' · dari status batal' else '' end);
end $$;

-- ---------- PROFIL: merek, notifikasi, masa coba ----------
alter table public.profiles add column if not exists brand jsonb;
alter table public.profiles add column if not exists notify jsonb;
alter table public.profiles add column if not exists trial_used boolean not null default false;

create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() and not public.lk_trusted() then
    new.plan := old.plan;
    new.plan_until := old.plan_until;
    new.is_admin := old.is_admin;
    new.suspended := old.suspended;
    new.email := old.email;
    new.trial_used := old.trial_used;
  end if;
  if new.brand is not null and length(new.brand::text) > 8000 then raise exception 'Data merek terlalu besar'; end if;
  if new.notify is not null and length(new.notify::text) > 1000 then raise exception 'Data notifikasi terlalu besar'; end if;
  return new;
end $$;

create or replace function public.start_trial()
returns void language plpgsql security definer set search_path = public as $$
declare s public.platform_settings; p public.profiles;
begin
  if auth.uid() is null then raise exception 'Silakan masuk dulu.'; end if;
  select * into s from public.platform_settings where id = 1;
  if coalesce(s.trial_days, 0) <= 0 then raise exception 'Masa coba sedang tidak tersedia.'; end if;
  select * into p from public.profiles where id = auth.uid() for update;
  if p.trial_used then raise exception 'Masa coba sudah pernah dipakai.'; end if;
  if public.effective_plan(p.id) <> 'free' then raise exception 'Anda sudah berlangganan.'; end if;
  if not exists (select 1 from public.plans where id = s.trial_plan and active) then raise exception 'Paket masa coba tidak tersedia.'; end if;
  perform set_config('lk.trusted', '1', true);
  update public.profiles set plan = s.trial_plan, plan_until = now() + make_interval(days => s.trial_days), trial_used = true where id = p.id;
  perform set_config('lk.trusted', '', true);
  perform public.log_action('trial.start', p.email || ' → ' || s.trial_plan || ' ' || s.trial_days || ' hari');
end $$;

-- ---------- TIM & RUANG KERJA ----------
create table if not exists public.team_members (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  member_id uuid references public.profiles(id) on delete cascade,
  role text not null default 'editor' check (role in ('editor', 'viewer')),
  status text not null default 'pending' check (status in ('pending', 'active')),
  created_at timestamptz not null default now(),
  primary key (owner_id, email)
);
create index if not exists team_member_idx on public.team_members(member_id);
alter table public.team_members enable row level security;
drop policy if exists "pemilik kelola tim" on public.team_members;
create policy "pemilik kelola tim" on public.team_members for all using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid());
drop policy if exists "anggota lihat keanggotaan" on public.team_members;
create policy "anggota lihat keanggotaan" on public.team_members for select using (member_id = auth.uid());

/* Boleh melihat data milik p_owner (pemilik, anggota tim aktif, atau admin) */
create or replace function public.can_access(p_owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_owner = auth.uid() or public.is_admin() or exists (
    select 1 from public.team_members t where t.owner_id = p_owner and t.member_id = auth.uid() and t.status = 'active')
$$;
/* Boleh mengubah data milik p_owner (pemilik atau anggota tim berperan editor) */
create or replace function public.can_edit(p_owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_owner = auth.uid() or exists (
    select 1 from public.team_members t where t.owner_id = p_owner and t.member_id = auth.uid() and t.status = 'active' and t.role = 'editor')
$$;

create or replace function public.invite_member(p_email text, p_role text)
returns void language plpgsql security definer set search_path = public as $$
declare v_seats int; v_used int; v_member uuid; v_email text := lower(trim(p_email));
begin
  if auth.uid() is null then raise exception 'Silakan masuk dulu.'; end if;
  if p_role not in ('editor', 'viewer') then raise exception 'Peran tidak valid'; end if;
  if v_email = (select email from public.profiles where id = auth.uid()) then raise exception 'Itu email Anda sendiri.'; end if;
  select coalesce(team_seats, 0) into v_seats from public.plans where id = public.effective_plan(auth.uid());
  select count(*) into v_used from public.team_members where owner_id = auth.uid() and email <> v_email;
  if v_used >= coalesce(v_seats, 0) then raise exception 'Kuota anggota tim paket Anda sudah penuh. Silakan upgrade.'; end if;
  select id into v_member from public.profiles where lower(email) = v_email;
  insert into public.team_members (owner_id, email, member_id, role, status)
  values (auth.uid(), v_email, v_member, p_role, case when v_member is null then 'pending' else 'active' end)
  on conflict (owner_id, email) do update set role = excluded.role;
  perform public.log_action('team.invite', v_email || ' (' || p_role || ')');
end $$;

/* Ruang kerja tim yang bisa diakses pengguna ini */
create or replace function public.my_workspaces()
returns table (owner_id uuid, role text, owner_email text, owner_name text)
language sql stable security definer set search_path = public as $$
  select t.owner_id, t.role, p.email, p.full_name from public.team_members t
  join public.profiles p on p.id = t.owner_id
  where t.member_id = auth.uid() and t.status = 'active'
$$;

/* Pengguna baru: buat profil + aktifkan undangan tim yang menunggu */
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  update public.team_members set member_id = new.id, status = 'active' where lower(email) = lower(new.email);
  return new;
end $$;

-- Kebijakan akses: pemilik + anggota tim (editor bisa mengubah, viewer hanya melihat)
drop policy if exists "pemilik kelola halaman" on public.pages;
drop policy if exists "akses halaman" on public.pages;
create policy "akses halaman" on public.pages for select using (public.can_access(owner_id));
drop policy if exists "ubah halaman" on public.pages;
create policy "ubah halaman" on public.pages for insert with check (public.can_edit(owner_id) or public.is_admin());
drop policy if exists "perbarui halaman" on public.pages;
create policy "perbarui halaman" on public.pages for update using (public.can_edit(owner_id) or public.is_admin()) with check (public.can_edit(owner_id) or public.is_admin());
drop policy if exists "hapus halaman" on public.pages;
create policy "hapus halaman" on public.pages for delete using (owner_id = auth.uid() or public.is_admin());

drop policy if exists "pemilik versi" on public.page_versions;
create policy "pemilik versi" on public.page_versions for all
  using (public.can_access(owner_id)) with check (public.can_edit(owner_id));

drop policy if exists "pemilik lihat leads" on public.leads;
create policy "pemilik lihat leads" on public.leads for select using (public.can_access(owner_id));
drop policy if exists "pemilik ubah leads" on public.leads;
create policy "pemilik ubah leads" on public.leads for update using (public.can_edit(owner_id));
drop policy if exists "pemilik hapus leads" on public.leads;
create policy "pemilik hapus leads" on public.leads for delete using (public.can_edit(owner_id) or public.is_admin());

drop policy if exists "pemilik baca events" on public.events;
create policy "pemilik baca events" on public.events for select using (public.can_access(owner_id));

drop policy if exists "pemilik lihat wishes" on public.wishes;
create policy "pemilik lihat wishes" on public.wishes for select using (public.can_access(owner_id));
drop policy if exists "pemilik ubah wishes" on public.wishes;
create policy "pemilik ubah wishes" on public.wishes for update using (public.can_edit(owner_id));
drop policy if exists "pemilik hapus wishes" on public.wishes;
create policy "pemilik hapus wishes" on public.wishes for delete using (public.can_edit(owner_id) or public.is_admin());

drop policy if exists "pemilik global" on public.global_sections;
create policy "pemilik global" on public.global_sections for all using (public.can_access(owner_id)) with check (public.can_edit(owner_id));
drop policy if exists "pemilik media" on public.media;
create policy "pemilik media" on public.media for all using (public.can_access(owner_id)) with check (public.can_edit(owner_id));
drop policy if exists "pemilik koleksi" on public.collections;
create policy "pemilik koleksi" on public.collections for all using (public.can_access(owner_id)) with check (public.can_edit(owner_id));
drop policy if exists "pemilik entri" on public.entries;
create policy "pemilik entri" on public.entries for all
  using (public.can_access(owner_id))
  with check (public.can_edit(owner_id) and exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = entries.owner_id));

-- Fungsi terbit: anggota tim editor juga boleh
create or replace function public.publish_page(p_page uuid)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages;
begin
  update public.pages set published = true, published_content = content, published_at = now(),
    scheduled_content = null, scheduled_at = null
  where id = p_page and (public.can_edit(owner_id) or public.is_admin())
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
  where id = p_page and (public.can_edit(owner_id) or public.is_admin())
  returning * into pg;
  if pg.id is null then raise exception 'Halaman tidak ditemukan'; end if;
  return to_json(pg);
end $$;

create or replace function public.unpublish_page(p_page uuid)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages;
begin
  update public.pages set published = false, scheduled_content = null, scheduled_at = null
  where id = p_page and (public.can_edit(owner_id) or public.is_admin()) returning * into pg;
  if pg.id is null then raise exception 'Halaman tidak ditemukan'; end if;
  return to_json(pg);
end $$;

-- ---------- SLUG TERLARANG & DOMAIN SENDIRI ----------
create or replace function public.reserved_slug(p_slug text)
returns boolean language sql immutable as $$
  select p_slug = any (array[
    'www','app','admin','api','dashboard','login','mail','p','masuk','daftar','editor','akun','auth','oauth','sso','account','accounts',
    'billing','tagihan','pembayaran','payment','pay','checkout','invoice','support','bantuan','help','cs','status','blog','docs','dokumentasi',
    'cdn','static','assets','media','img','images','files','download','ftp','smtp','imap','pop','webmail','email','ns1','ns2','dns',
    'secure','security','verify','verifikasi','verification','update','reset','password','sandi','signin','signup','register','portal',
    'official','resmi','landingkit','syababhacks','root','system','sistem','test','staging','dev','demo','beta','internal',
    'bank','bca','bri','bni','mandiri','bsi','btn','cimb','danamon','permata','ocbc','jenius','dana','ovo','gopay','shopeepay','linkaja',
    'paypal','google','facebook','instagram','whatsapp','tiktok','apple','microsoft','shopee','tokopedia','lazada','bukalapak','gojek','grab',
    'pajak','djp','bpjs','kemenkes','polri','kominfo','komdigi','pemerintah','gov'])
  or p_slug ~ '(login|signin|verifikasi|verify|password|sandi|otp|reset-akun|klaim-hadiah|undian-resmi|bansos)'
$$;

alter table public.pages add column if not exists domain_verified boolean not null default false;
alter table public.pages add column if not exists domain_token text not null default encode(gen_random_bytes(9), 'hex');
-- domain yang sudah dipakai sebelum v8 dianggap terverifikasi (sudah ditambahkan manual oleh admin)
do $$ begin
  if not exists (select 1 from public.audit_logs where action = 'migrate.v8_domains') then
    update public.pages set domain_verified = true where custom_domain is not null;
    insert into public.audit_logs (actor_email, action, detail) values ('sistem', 'migrate.v8_domains', 'domain lama ditandai terverifikasi');
  end if;
end $$;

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
  if tg_op = 'INSERT' then
    select count(*) into cnt from public.pages where owner_id = new.owner_id;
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

/* Domain publik hanya dilayani bila sudah diverifikasi */
create or replace function public.get_public_page(p_slug text default null, p_domain text default null)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; v_content jsonb; extra json;
begin
  perform public.run_due_schedules();
  select p.* into pg from public.pages p join public.profiles pr on pr.id = p.owner_id and not pr.suspended
  where p.published and ((p_slug is not null and p.slug = p_slug) or (p_domain is not null and p.custom_domain = lower(p_domain) and p.domain_verified)) limit 1;
  if pg.id is null then return null; end if;
  v_content := coalesce(pg.published_content, pg.content);
  extra := public.page_payload(pg.owner_id, v_content);
  return json_build_object(
    'page', json_build_object('id', pg.id, 'title', pg.title, 'slug', pg.slug, 'owner_id', pg.owner_id, 'content', v_content),
    'show_badge', public.plan_has(pg.owner_id, 'badge'),
    'globals', extra->'globals', 'collections', extra->'collections'
  );
end $$;

create or replace function public.get_public_entry(p_slug text, p_domain text, p_collection text, p_entry text)
returns json language plpgsql security definer set search_path = public as $$
declare pg public.pages; c public.collections; e public.entries; v_content jsonb; extra json;
begin
  select p.* into pg from public.pages p join public.profiles pr on pr.id = p.owner_id and not pr.suspended
  where p.published and ((p_slug is not null and p.slug = p_slug) or (p_domain is not null and p.custom_domain = lower(p_domain) and p.domain_verified)) limit 1;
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

-- ---------- TEMPLATE PRIBADI ----------
create table if not exists public.user_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists user_templates_owner_idx on public.user_templates(owner_id, created_at desc);
alter table public.user_templates enable row level security;
drop policy if exists "pemilik template" on public.user_templates;
create policy "pemilik template" on public.user_templates for all using (public.can_access(owner_id)) with check (public.can_edit(owner_id));
create or replace function public.limit_user_templates()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.user_templates where owner_id = new.owner_id) >= 50 then raise exception 'Maksimal 50 template pribadi.'; end if;
  if length(new.content::text) > 500000 then raise exception 'Template terlalu besar.'; end if;
  return new;
end $$;
drop trigger if exists user_templates_limit on public.user_templates;
create trigger user_templates_limit before insert on public.user_templates for each row execute function public.limit_user_templates();

-- ---------- LAPORAN PENYALAHGUNAAN ----------
create table if not exists public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 80),
  detail text not null default '' check (char_length(detail) <= 1000),
  contact text not null default '' check (char_length(contact) <= 120),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);
create index if not exists abuse_reports_idx on public.abuse_reports(status, created_at desc);
alter table public.abuse_reports enable row level security;
drop policy if exists "admin laporan" on public.abuse_reports;
create policy "admin laporan" on public.abuse_reports for select using (public.is_admin());

create or replace function public.report_page(p_page uuid, p_reason text, p_detail text default '', p_contact text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_recent int;
begin
  if not exists (select 1 from public.pages where id = p_page and published) then raise exception 'Halaman tidak ditemukan'; end if;
  select count(*) into v_recent from public.abuse_reports where page_id = p_page and created_at > now() - interval '1 hour';
  if v_recent >= 20 then raise exception 'Terlalu banyak laporan, coba lagi nanti.'; end if;
  insert into public.abuse_reports (page_id, reason, detail, contact)
  values (p_page, left(btrim(coalesce(p_reason, 'Lainnya')), 80), left(coalesce(p_detail, ''), 1000), left(coalesce(p_contact, ''), 120));
end $$;

create or replace function public.admin_list_reports()
returns table (id uuid, page_id uuid, page_slug text, page_title text, reason text, detail text, contact text, status text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.page_id, p.slug, p.title, r.reason, r.detail, r.contact, r.status, r.created_at
  from public.abuse_reports r join public.pages p on p.id = r.page_id
  where public.is_admin() order by (r.status = 'open') desc, r.created_at desc limit 500
$$;

create or replace function public.admin_resolve_report(p_id uuid, p_unpublish boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r public.abuse_reports;
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  update public.abuse_reports set status = 'resolved' where id = p_id returning * into r;
  if r.id is null then raise exception 'Laporan tidak ditemukan'; end if;
  if p_unpublish then
    update public.pages set published = false where id = r.page_id;
    -- tutup juga laporan lain untuk halaman yang sama
    update public.abuse_reports set status = 'resolved' where page_id = r.page_id;
  end if;
  perform public.log_action(case when p_unpublish then 'report.takedown' else 'report.dismiss' end, r.page_id::text || ' · ' || r.reason);
end $$;

-- ---------- LEAD: notifikasi pemilik ----------
drop function if exists public.submit_lead(uuid, jsonb, text);
create or replace function public.submit_lead(p_page uuid, p_data jsonb, p_source text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid; v_hook text; v_title text; v_recent int; v_notify jsonb; sec public.platform_secrets; v_order boolean;
begin
  if length(p_data::text) > 8000 then raise exception 'Data terlalu besar'; end if;
  select owner_id, webhook_url, title into v_owner, v_hook, v_title from public.pages where id = p_page and published;
  if v_owner is null then raise exception 'Halaman tidak ditemukan'; end if;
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
        body := jsonb_build_object('event', case when p_data->>'_type' = 'order' then 'order.created' else 'lead.created' end,
          'page', v_title, 'page_id', p_page, 'source', p_source, 'data', p_data, 'created_at', now()),
        headers := '{"Content-Type":"application/json"}'::jsonb
      );
    exception when others then null;
    end;
  end if;

  -- notifikasi email/WA ke pemilik lewat Edge Function notify-lead (bila admin sudah memasangnya)
  select notify into v_notify from public.profiles where id = v_owner;
  v_order := p_data->>'_type' = 'order';
  select * into sec from public.platform_secrets where id = 1;
  if sec.notify_url is not null and v_notify is not null
     and (coalesce(v_notify->>'email', '') <> '' or coalesce(v_notify->>'wa', '') <> '')
     and ((v_order and coalesce((v_notify->>'onOrder')::boolean, true)) or (not v_order and coalesce((v_notify->>'onLead')::boolean, true))) then
    begin
      perform net.http_post(
        url := sec.notify_url,
        body := jsonb_build_object('owner_id', v_owner, 'page', v_title, 'page_id', p_page, 'kind', case when v_order then 'order' else 'lead' end, 'data', p_data, 'source', p_source),
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', coalesce(sec.notify_secret, ''))
      );
    exception when others then null;
    end;
  end if;
end $$;

-- ---------- KUOTA AI ----------
create table if not exists public.ai_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null default current_date,
  calls int not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
drop policy if exists "lihat kuota ai" on public.ai_usage;
create policy "lihat kuota ai" on public.ai_usage for select using (user_id = auth.uid());

-- ---------- GRANTS ----------
grant execute on function public.report_page(uuid, text, text, text) to anon, authenticated;
grant execute on function public.start_trial() to authenticated;
grant execute on function public.invite_member(text, text) to authenticated;
grant execute on function public.my_workspaces() to authenticated;
grant execute on function public.admin_list_reports() to authenticated;
grant execute on function public.admin_resolve_report(uuid, boolean) to authenticated;
grant execute on function public.admin_save_settings(jsonb) to authenticated;
grant execute on function public.submit_lead(uuid, jsonb, text) to anon, authenticated;
revoke execute on function public.start_trial() from anon, public;
revoke execute on function public.invite_member(text, text) from anon, public;
revoke execute on function public.activate_invoice_plan(public.invoices) from anon, authenticated, public;
revoke execute on function public.voucher_quote(text, text, int, uuid) from anon, authenticated, public;

-- Setelah deploy Edge Function notify-lead, isi (di SQL Editor, ganti nilainya):
-- update public.platform_secrets set notify_url = 'https://<ref>.supabase.co/functions/v1/notify-lead', notify_secret = '<rahasia-acak-panjang>' where id = 1;
