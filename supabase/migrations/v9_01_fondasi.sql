-- LandingKit v9 · Tahap 1 (Fondasi): anti-spam formulir & ucapan tamu
-- Jalankan di Supabase SQL Editor SETELAH schema.sql dan v8_maraton.sql. Aman dijalankan ulang.
--
-- Isi:
--  1. Kolom jebakan (honeypot) & waktu isi minimum diperiksa di server — kiriman bot dibuang diam-diam.
--  2. Batas kiriman per jaringan (IP, disimpan sebagai hash harian — IP asli tidak disimpan).
--     Batasnya longgar (15 per halaman per 10 menit) karena banyak pengunjung berbagi IP:
--     WiFi pesantren/kantor dan jaringan seluler (CGNAT).
--  3. Opsi "Wajibkan Cloudflare Turnstile" (Superadmin → Pengaturan). Saat aktif, formulir hanya
--     diterima lewat Edge Function lead-submit yang memverifikasi token Turnstile.

-- ---------- PENGATURAN ----------
alter table public.platform_settings add column if not exists turnstile_required boolean not null default false;

create or replace function public.admin_save_settings(p_patch jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  update public.platform_settings set
    trial_days = coalesce((p_patch->>'trial_days')::int, trial_days),
    trial_plan = coalesce(p_patch->>'trial_plan', trial_plan),
    announcement = coalesce(left(p_patch->>'announcement', 500), announcement),
    turnstile_required = coalesce((p_patch->>'turnstile_required')::boolean, turnstile_required)
  where id = 1;
  perform public.log_action('settings.update', left(p_patch::text, 200));
end $$;

-- ---------- BATAS KIRIMAN PER JARINGAN ----------
create table if not exists public.submit_throttle (
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists submit_throttle_key_time on public.submit_throttle (key, created_at);
alter table public.submit_throttle enable row level security; -- tanpa policy: hanya fungsi definer yang menyentuh

/** IP pengirim: dari Edge Function (lk.client_ip) atau header permintaan PostgREST */
create or replace function public.client_ip() returns text language plpgsql stable as $$
declare h json; v text;
begin
  v := nullif(current_setting('lk.client_ip', true), '');
  if v is null then
    begin
      h := nullif(current_setting('request.headers', true), '')::json;
    exception when others then h := null;
    end;
    if h is not null then
      v := coalesce(nullif(h->>'cf-connecting-ip', ''), nullif(h->>'x-real-ip', ''), nullif(h->>'x-forwarded-for', ''));
    end if;
  end if;
  return nullif(btrim(split_part(coalesce(v, ''), ',', 1)), '');
end $$;

/** Catat satu kiriman; false bila jaringan ini sudah melewati batas. IP disimpan sebagai hash harian. */
create or replace function public.throttle_hit(p_scope text, p_limit int, p_window interval)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_ip text := public.client_ip(); v_key text; v_n int;
begin
  if v_ip is null then return true; end if;
  v_key := p_scope || ':' || md5(v_ip || ':' || current_date::text || ':landingkit');
  select count(*) into v_n from public.submit_throttle where key = v_key and created_at > now() - p_window;
  if v_n >= p_limit then return false; end if;
  insert into public.submit_throttle (key) values (v_key);
  if random() < 0.02 then delete from public.submit_throttle where created_at < now() - interval '1 day'; end if;
  return true;
end $$;

-- ---------- KIRIM LEAD / PESANAN ----------
create or replace function public.submit_lead(p_page uuid, p_data jsonb, p_source text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid; v_hook text; v_title text; v_recent int; v_notify jsonb; sec public.platform_secrets; v_order boolean;
begin
  -- jebakan bot: kolom tersembunyi terisi, atau formulir dikirim < 1,5 detik setelah halaman dibuka → buang diam-diam
  if coalesce(p_data->>'_hp', '') <> '' then return; end if;
  if coalesce(p_data->>'_t', '') ~ '^[0-9]{1,9}$' and (p_data->>'_t')::int < 1500 then return; end if;
  if coalesce((select turnstile_required from public.platform_settings where id = 1), false)
     and coalesce(current_setting('lk.captcha', true), '') <> 'ok' then
    raise exception 'Verifikasi anti-spam belum selesai. Muat ulang halaman lalu coba lagi.';
  end if;
  p_data := p_data - '_hp' - '_t' - '_ts';

  if length(p_data::text) > 8000 then raise exception 'Data terlalu besar'; end if;
  select owner_id, webhook_url, title into v_owner, v_hook, v_title from public.pages where id = p_page and published;
  if v_owner is null then raise exception 'Halaman tidak ditemukan'; end if;
  -- batas total per halaman dilonggarkan (dulu 30) karena kini ada batas per jaringan; cukup untuk lonjakan iklan
  select count(*) into v_recent from public.leads where page_id = p_page and created_at > now() - interval '10 minutes';
  if v_recent >= 120 then raise exception 'Terlalu banyak kiriman, coba lagi nanti.'; end if;
  if not public.throttle_hit('lead:' || p_page::text, 15, interval '10 minutes')
     or not public.throttle_hit('lead', 300, interval '1 hour') then
    raise exception 'Terlalu banyak kiriman dari jaringan Anda. Coba lagi beberapa menit lagi.';
  end if;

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

/** Dipanggil Edge Function lead-submit setelah token Turnstile terverifikasi. Hanya service_role. */
create or replace function public.submit_lead_verified(p_page uuid, p_data jsonb, p_source text, p_ip text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('lk.captcha', 'ok', true);
  perform set_config('lk.client_ip', coalesce(p_ip, ''), true);
  perform public.submit_lead(p_page, p_data, p_source);
  perform set_config('lk.captcha', '', true);
  perform set_config('lk.client_ip', '', true);
end $$;

-- ---------- UCAPAN TAMU ----------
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
  if not public.throttle_hit('wish:' || p_page::text, 15, interval '10 minutes') then
    raise exception 'Terlalu banyak ucapan dari jaringan Anda. Coba lagi beberapa menit lagi.';
  end if;
  insert into public.wishes (page_id, owner_id, name, message) values (p_page, v_owner, left(p_name, 60), left(p_message, 400));
end $$;

-- ---------- HAK AKSES ----------
revoke execute on function public.throttle_hit(text, int, interval) from anon, authenticated, public;
revoke execute on function public.client_ip() from anon, authenticated, public;
revoke execute on function public.submit_lead_verified(uuid, jsonb, text, text) from anon, authenticated, public;
grant execute on function public.submit_lead_verified(uuid, jsonb, text, text) to service_role;
grant execute on function public.submit_lead(uuid, jsonb, text) to anon, authenticated;
grant execute on function public.submit_wish(uuid, text, text) to anon, authenticated;
grant execute on function public.admin_save_settings(jsonb) to authenticated;
