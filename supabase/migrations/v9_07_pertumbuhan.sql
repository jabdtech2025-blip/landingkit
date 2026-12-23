-- LandingKit v9 · Tahap 9 · Pertumbuhan: referral, paket agensi (kunci bagian), galeri template komunitas
-- Aman dijalankan ulang. Tanpa file ini: menu Ajak teman, kunci bagian, dan galeri komunitas menampilkan pesan
-- bahwa migrasi belum dijalankan; fitur lain tetap jalan.

-- ======================= 1) REFERRAL =======================
alter table public.platform_settings add column if not exists referral_days int not null default 30 check (referral_days between 0 and 365);
alter table public.profiles add column if not exists referral_code text unique;
alter table public.profiles add column if not exists referred_by uuid references public.profiles(id) on delete set null;
alter table public.profiles add column if not exists bonus_days int not null default 0 check (bonus_days >= 0);

create table if not exists public.referral_rewards (
  id uuid primary key default gen_random_uuid(),
  referrer uuid not null references public.profiles(id) on delete cascade,
  referred uuid not null unique references public.profiles(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  days int not null,
  applied boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.referral_rewards enable row level security;
drop policy if exists "lihat hadiah referral" on public.referral_rewards;
create policy "lihat hadiah referral" on public.referral_rewards for select using (referrer = auth.uid() or public.is_admin());

-- Pengguna tidak bisa mengubah kolom referral/bonus sendiri
create or replace function public.profile_referral_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() or public.lk_trusted() or auth.uid() is null then return new; end if;
  new.referral_code := old.referral_code;
  new.referred_by := old.referred_by;
  new.bonus_days := old.bonus_days;
  return new;
end $$;
drop trigger if exists profile_referral_guard on public.profiles;
create trigger profile_referral_guard before update on public.profiles for each row execute function public.profile_referral_guard();

/* Kode & statistik referral milik saya (kode dibuat saat pertama kali diminta) */
create or replace function public.my_referral()
returns json language plpgsql security definer set search_path = public as $$
declare v_code text; v_days int;
begin
  if auth.uid() is null then raise exception 'Silakan masuk dulu.'; end if;
  select referral_code into v_code from public.profiles where id = auth.uid();
  if v_code is null then
    loop
      v_code := lower(substr(md5(random()::text || clock_timestamp()::text), 1, 7));
      begin
        perform set_config('lk.trusted', '1', true);
        update public.profiles set referral_code = v_code where id = auth.uid();
        perform set_config('lk.trusted', '', true);
        exit;
      exception when unique_violation then null;
      end;
    end loop;
  end if;
  select referral_days into v_days from public.platform_settings where id = 1;
  return json_build_object(
    'code', v_code, 'reward_days', coalesce(v_days, 0),
    'signups', (select count(*) from public.profiles where referred_by = auth.uid()),
    'rewarded', (select count(*) from public.referral_rewards where referrer = auth.uid()),
    'days_earned', (select coalesce(sum(days), 0) from public.referral_rewards where referrer = auth.uid()),
    'bonus_pending', (select bonus_days from public.profiles where id = auth.uid()));
end $$;
grant execute on function public.my_referral() to authenticated;

/* Dipanggil sekali setelah mendaftar lewat tautan ?ref=KODE */
create or replace function public.claim_referral(p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me public.profiles; ref uuid;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null or me.referred_by is not null or me.created_at < now() - interval '3 days' then return false; end if;
  if exists (select 1 from public.invoices where user_id = me.id and status = 'paid') then return false; end if;
  select id into ref from public.profiles where referral_code = lower(btrim(p_code)) and id <> me.id and not suspended;
  if ref is null then return false; end if;
  perform set_config('lk.trusted', '1', true);
  update public.profiles set referred_by = ref where id = me.id;
  perform set_config('lk.trusted', '', true);
  return true;
end $$;
grant execute on function public.claim_referral(text) to authenticated;

/* Aktivasi paket + hadiah referral: pembayaran PERTAMA pengguna yang diajak → pengajak dapat bonus hari.
   Bonus langsung menambah masa aktif bila paket berbayar pengajak sedang berjalan; bila tidak, disimpan dan
   dipakai saat pengajak membayar berikutnya. */
create or replace function public.activate_invoice_plan(r public.invoices)
returns void language plpgsql security definer set search_path = public as $$
declare v_days int; v_ref uuid; v_bonus int; v_me_bonus int; paid_cnt int; ref_p public.profiles;
begin
  select case when billing = 'once' then once_days else 30 * r.months end into v_days from public.plans where id = r.plan;
  perform set_config('lk.trusted', '1', true);
  -- bonus milik pengguna ini (dari mengajak teman) ikut dipakai sekarang
  select bonus_days into v_me_bonus from public.profiles where id = r.user_id;
  update public.profiles set plan = r.plan,
    plan_until = case when plan = r.plan and plan_until > now() then plan_until else now() end
                 + make_interval(days => coalesce(v_days, 30 * r.months) + coalesce(v_me_bonus, 0)),
    bonus_days = 0
  where id = r.user_id;
  if coalesce(v_me_bonus, 0) > 0 then
    update public.referral_rewards set applied = true where referrer = r.user_id and not applied;
  end if;
  -- hadiah untuk pengajak
  select referred_by into v_ref from public.profiles where id = r.user_id;
  select count(*) into paid_cnt from public.invoices where user_id = r.user_id and status = 'paid';
  select coalesce(referral_days, 0) into v_bonus from public.platform_settings where id = 1;
  if v_ref is not null and paid_cnt <= 1 and v_bonus > 0 and r.amount > 0
     and not exists (select 1 from public.referral_rewards where referred = r.user_id) then
    select * into ref_p from public.profiles where id = v_ref;
    if ref_p.plan <> 'free' and ref_p.plan_until > now()
       and exists (select 1 from public.invoices where user_id = v_ref and status = 'paid') then
      update public.profiles set plan_until = plan_until + make_interval(days => v_bonus) where id = v_ref;
      insert into public.referral_rewards (referrer, referred, invoice_id, days, applied) values (v_ref, r.user_id, r.id, v_bonus, true);
    else
      update public.profiles set bonus_days = bonus_days + v_bonus where id = v_ref;
      insert into public.referral_rewards (referrer, referred, invoice_id, days, applied) values (v_ref, r.user_id, r.id, v_bonus, false);
    end if;
    perform public.log_action('referral.reward', ref_p.email || ' +' || v_bonus || ' hari dari ' || r.email);
  end if;
  perform set_config('lk.trusted', '', true);
end $$;
revoke execute on function public.activate_invoice_plan(public.invoices) from anon, authenticated, public;

-- ======================= 2) PAKET AGENSI & KUNCI BAGIAN =======================
alter table public.plans add column if not exists agency boolean not null default false;

create or replace function public.plan_has(uid uuid, feature text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select case feature
      when 'badge' then p.badge when 'custom_domain' then p.custom_domain when 'csv' then p.csv
      when 'sources' then p.sources when 'integrations' then p.integrations
      when 'custom_css' then p.custom_css when 'schedule' then p.schedule when 'agency' then p.agency else false end
    from public.plans p where p.id = public.effective_plan(uid)
  ), feature = 'badge')
$$;

do $$ begin
  if not exists (select 1 from public.plans where id = 'agensi') then
    insert into public.plans (id, name, tagline, price, sort, highlight, pages, collections, entries, versions, badge, custom_domain, csv, sources, integrations, custom_css, schedule, features, agency, team_seats, subpages)
    values ('agensi', 'Agensi', 'Kelola situs banyak klien', 349000, 3, false, 100, 200, 20000, 50, false, true, true, true, true, true, true,
      array['100 situs klien', 'Subhalaman 50 per situs', '15 anggota tim', 'Kunci bagian agar klien tidak merusak desain', 'Review klien tanpa akun', 'Semua fitur Bisnis'],
      true, 15, 50);
    update public.plans set sort = sort + 1 where id <> 'agensi' and sort >= 3;
  end if;
exception when undefined_column then
  -- kolom team_seats/subpages belum ada (migrasi lama belum dijalankan): lewati, bisa dibuat manual di Superadmin
  null;
end $$;

/* Bagian yang dikunci pemilik tidak boleh diubah/dihapus anggota tim (dicek di database, bukan hanya tampilan) */
create or replace function public.page_lock_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare blk jsonb;
begin
  if auth.uid() is null or auth.uid() = new.owner_id or public.is_admin() or public.lk_trusted() then return new; end if;
  for blk in select x from jsonb_array_elements(coalesce(old.content->'blocks', '[]'::jsonb)) x where (x->>'locked')::boolean is true loop
    if not exists (select 1 from jsonb_array_elements(coalesce(new.content->'blocks', '[]'::jsonb)) y where y = blk) then
      raise exception 'Bagian "%" dikunci pemilik dan tidak bisa diubah atau dihapus.', coalesce(blk->'props'->>'title', blk->>'type');
    end if;
  end loop;
  -- anggota tim juga tidak bisa membuka kunci atau mengunci bagian baru
  if exists (select 1 from jsonb_array_elements(coalesce(new.content->'blocks', '[]'::jsonb)) y
             where (y->>'locked')::boolean is true
               and not exists (select 1 from jsonb_array_elements(coalesce(old.content->'blocks', '[]'::jsonb)) x where x = y)) then
    raise exception 'Hanya pemilik yang bisa mengunci bagian.';
  end if;
  return new;
end $$;
drop trigger if exists page_lock_guard on public.pages;
create trigger page_lock_guard before update on public.pages for each row execute function public.page_lock_guard();

-- ======================= 3) GALERI TEMPLATE KOMUNITAS =======================
alter table public.user_templates add column if not exists shared boolean not null default false;
alter table public.user_templates add column if not exists shared_at timestamptz;
alter table public.user_templates add column if not exists description text not null default '';
alter table public.user_templates add column if not exists category text not null default 'lainnya';
alter table public.user_templates add column if not exists author_name text not null default '';
alter table public.user_templates add column if not exists public_content jsonb;
alter table public.user_templates add column if not exists uses int not null default 0;
alter table public.user_templates add column if not exists hidden boolean not null default false;
create index if not exists user_templates_shared_idx on public.user_templates(shared, uses desc) where shared and not hidden;

/* Salinan publik dibersihkan dari data pribadi & kode: nomor WA, piksel, webhook, kode head, A/B, keranjang */
create or replace function public.sanitize_template(c jsonb)
returns jsonb language sql immutable as $$
  select jsonb_set(
    (c - 'tracking' - 'headCode' - 'abtest' - 'cart' - 'lang'),
    '{seo}', coalesce(c->'seo', '{}'::jsonb) - 'whatsapp' - 'favicon' || '{"whatsapp":""}'::jsonb)
$$;

create or replace function public.share_template(p_id uuid, p_shared boolean, p_description text default '', p_category text default 'lainnya', p_author text default '')
returns void language plpgsql security definer set search_path = public as $$
declare t public.user_templates;
begin
  select * into t from public.user_templates where id = p_id;
  if t.id is null or t.owner_id <> auth.uid() then raise exception 'Template tidak ditemukan.'; end if;
  if p_category not in ('bisnis', 'jasa', 'produk', 'undangan', 'acara', 'personal', 'lainnya') then p_category := 'lainnya'; end if;
  update public.user_templates set
    shared = p_shared,
    shared_at = case when p_shared then coalesce(shared_at, now()) else shared_at end,
    description = left(coalesce(p_description, ''), 200),
    category = p_category,
    author_name = left(coalesce(nullif(btrim(p_author), ''), (select full_name from public.profiles where id = auth.uid()), ''), 60),
    public_content = case when p_shared then public.sanitize_template(t.content) else null end
  where id = p_id;
end $$;
grant execute on function public.share_template(uuid, boolean, text, text, text) to authenticated;

create or replace function public.list_community_templates(p_category text default null, p_q text default null)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', t.id, 'name', t.name, 'description', t.description, 'category', t.category,
    'author_name', t.author_name, 'uses', t.uses, 'content', t.public_content, 'mine', t.owner_id = auth.uid()) order by t.uses desc, t.shared_at desc), '[]'::json)
  from (select t.* from public.user_templates t join public.profiles p on p.id = t.owner_id and not p.suspended
        where t.shared and not t.hidden and t.public_content is not null
          and (p_category is null or t.category = p_category)
          and (nullif(btrim(coalesce(p_q, '')), '') is null or (t.name || ' ' || t.description) ilike '%' || btrim(p_q) || '%')
        order by t.uses desc, t.shared_at desc limit 60) t
$$;
grant execute on function public.list_community_templates(text, text) to anon, authenticated;

create or replace function public.use_community_template(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb;
begin
  if auth.uid() is null then raise exception 'Silakan masuk dulu.'; end if;
  update public.user_templates set uses = uses + case when owner_id = auth.uid() then 0 else 1 end
  where id = p_id and shared and not hidden returning public_content into c;
  if c is null then raise exception 'Template tidak tersedia.'; end if;
  return c;
end $$;
grant execute on function public.use_community_template(uuid) to authenticated;

create or replace function public.admin_hide_template(p_id uuid, p_hidden boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin.'; end if;
  update public.user_templates set hidden = p_hidden where id = p_id;
  perform public.log_action(case when p_hidden then 'template.hide' else 'template.show' end, p_id::text);
end $$;
grant execute on function public.admin_hide_template(uuid, boolean) to authenticated;
