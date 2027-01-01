-- Lamankit v9.12 (sebelumnya Lamanin) · ganti nama
-- 1) "lamankit" ikut menjadi slug terlarang (selain admin); "lamanin" tetap terlarang
-- 2) domain milik Lamankit sendiri tidak bisa dipasang sebagai domain sendiri pelanggan
-- Aman dijalankan ulang.

create or replace function public.reserved_slug(p_slug text)
returns boolean language sql immutable as $$
  select p_slug = any (array[
    'www','app','admin','api','dashboard','login','mail','p','masuk','daftar','editor','akun','auth','oauth','sso','account','accounts',
    'billing','tagihan','pembayaran','payment','pay','checkout','invoice','support','bantuan','help','cs','status','blog','docs','dokumentasi',
    'cdn','static','assets','media','img','images','files','download','ftp','smtp','imap','pop','webmail','email','ns1','ns2','dns',
    'secure','security','verify','verifikasi','verification','update','reset','password','sandi','signin','signup','register','portal',
    'official','resmi','landingkit','lamanin','lamankit','syababhacks','root','system','sistem','test','staging','dev','demo','beta','internal',
    'bank','bca','bri','bni','mandiri','bsi','btn','cimb','danamon','permata','ocbc','jenius','dana','ovo','gopay','shopeepay','linkaja',
    'paypal','google','facebook','instagram','whatsapp','tiktok','apple','microsoft','shopee','tokopedia','lazada','bukalapak','gojek','grab',
    'pajak','djp','bpjs','kemenkes','polri','kominfo','komdigi','pemerintah','gov'])
  or p_slug ~ '(login|signin|verifikasi|verify|password|sandi|otp|reset-akun|klaim-hadiah|undian-resmi|bansos)'
$$;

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
    if new.custom_domain ~ '(^|\.)(vercel\.app|netlify\.app|supabase\.co|landingkit\.id|lamanin\.web\.id|lamankit\.web\.id|lamankit\.id|lamankit\.com)$' then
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

-- 3) teks paket yang tersimpan di database (mis. 'Badge "Dibuat dengan Lamanin"')
update public.plans
set features = (select coalesce(array_agg(replace(f, 'Lamanin', 'Lamankit') order by i), '{}') from unnest(features) with ordinality as t(f, i))
where array_to_string(features, '|') like '%Lamanin%';
update public.plans set tagline = replace(tagline, 'Lamanin', 'Lamankit') where tagline like '%Lamanin%';
