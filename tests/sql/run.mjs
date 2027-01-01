// Uji skema + migrasi v8 di PGlite dengan tiruan auth/storage/net Supabase
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readFileSync, readdirSync } from 'node:fs'

const root = process.argv[2]
const db = new PGlite({ extensions: { pgcrypto } })
const stub = `
create role anon; create role authenticated; create role service_role;
-- seperti Supabase: pgcrypto di skema extensions, bukan public (menangkap bug search_path)
create schema extensions; create extension pgcrypto schema extensions;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
create schema net;
create table net.calls (url text, body jsonb, headers jsonb);
create function net.http_post(url text, body jsonb, headers jsonb) returns bigint language plpgsql as $$ begin insert into net.calls values (url, body, headers); return 1; end $$;
`
await db.exec(stub)
await db.exec(`alter database postgres set search_path = public, extensions`).catch(() => {})
await db.exec(`set search_path = public, extensions`)
let schema = readFileSync(`${root}/supabase/schema.sql`, 'utf8').replace(/create extension if not exists "pg_net";/, '')
await db.exec(schema)
// semua migrasi berurutan (v8_maraton, v9_01_…, v9_02_…), dua kali: harus aman dijalankan ulang
const migrations = readdirSync(`${root}/supabase/migrations`).filter((f) => f.endsWith('.sql')).sort()
for (let round = 0; round < 2; round++)
  for (const f of migrations) await db.exec(readFileSync(`${root}/supabase/migrations/${f}`, 'utf8'))
await db.exec(`grant usage on schema public, auth, net to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all tables in schema net to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;`)
console.log(`✓ schema.sql + ${migrations.join(', ')} berjalan (2× tanpa error)`)

let fails = 0
const ok = (cond, msg) => { if (cond) console.log('  ✓', msg); else { fails++; console.log('  ✗', msg) } }
async function as(uid, fn) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false);`)
  if (uid) await db.exec('set role authenticated'); else if (uid === null) await db.exec('set role anon')
  try { return await fn() } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`) }
}
const q = async (sql, params) => (await db.query(sql, params)).rows
const err = async (p) => { try { await p; return null } catch (e) { return e.message } }

const A = '11111111-1111-1111-1111-111111111111', B = '22222222-2222-2222-2222-222222222222', ADM = '33333333-3333-3333-3333-333333333333'
await db.exec(`insert into auth.users (id, email) values ('${A}', 'a@x.com'), ('${ADM}', 'admin@x.com');
update public.profiles set is_admin = true where id = '${ADM}';`)
ok((await q(`select count(*)::int n from public.profiles`))[0].n === 2, 'profil otomatis dibuat')

console.log('\n[Slug & halaman]')
ok(/tidak tersedia/.test(await as(A, () => err(q(`insert into public.pages (owner_id, title, slug) values ($1,'x','bca-login')`, [A]))) ?? ''), 'slug "bca-login" ditolak')
ok(/tidak tersedia/.test(await as(A, () => err(q(`insert into public.pages (owner_id, title, slug) values ($1,'x','support')`, [A]))) ?? ''), 'slug "support" ditolak')
await as(A, () => q(`insert into public.pages (owner_id, title, slug, content) values ($1,'Kopi','kopi-enak','{"blocks":[]}')`, [A]))
const page = (await q(`select * from public.pages where slug='kopi-enak'`))[0]
ok(!!page, 'slug biasa diterima')

console.log('\n[Domain sendiri]')
ok(/tidak tersedia di paket/.test(await as(A, () => err(q(`update public.pages set custom_domain='kopi.com' where id=$1`, [page.id]))) ?? ''), 'paket Gratis tidak bisa pakai domain')
await as(ADM, () => q(`select public.admin_set_plan($1, 'bisnis', 30)`, [A]))
ok(/Format domain/.test(await as(A, () => err(q(`update public.pages set custom_domain='bukan domain' where id=$1`, [page.id]))) ?? ''), 'format domain divalidasi')
ok(/tidak bisa dipakai/.test(await as(A, () => err(q(`update public.pages set custom_domain='hack.vercel.app' where id=$1`, [page.id]))) ?? ''), 'domain platform ditolak')
await as(A, () => q(`update public.pages set custom_domain='WWW.Kopi.com', published=true, published_content=content where id=$1`, [page.id]))
let p2 = (await q(`select custom_domain, domain_verified, domain_token from public.pages where id=$1`, [page.id]))[0]
ok(p2.custom_domain === 'www.kopi.com' && p2.domain_verified === false && p2.domain_token.length === 18, 'domain dinormalisasi, belum terverifikasi, token dibuat')
await as(A, () => q(`update public.pages set domain_verified=true where id=$1`, [page.id]))
ok((await q(`select domain_verified v from public.pages where id=$1`, [page.id]))[0].v === false, 'pengguna tidak bisa menandai sendiri terverifikasi')
ok((await as(null, () => q(`select public.get_public_page(null, 'www.kopi.com') r`)))[0].r === null, 'domain belum terverifikasi tidak dilayani')
await q(`update public.pages set domain_verified=true where id=$1`, [page.id]) // service role (Edge Function)
ok((await as(null, () => q(`select public.get_public_page(null, 'WWW.KOPI.COM') r`)))[0].r?.page?.slug === 'kopi-enak', 'setelah verifikasi, domain dilayani')
await as(A, () => q(`update public.pages set custom_domain='kopi2.com' where id=$1`, [page.id]))
ok((await q(`select domain_verified v from public.pages where id=$1`, [page.id]))[0].v === false, 'ganti domain → wajib verifikasi ulang')

console.log('\n[Tagihan]')
await as(ADM, () => q(`select public.admin_set_plan($1, 'free', 0)`, [A]))
const inv = (await as(A, () => q(`select public.create_invoice('pro', 1, 'manual', null) r`)))[0].r
ok(inv.status === 'unpaid' && inv.amount > 49000, 'tagihan manual dibuat dengan kode unik')
await as(A, () => q(`select public.cancel_my_invoice($1)`, [inv.id]))
await as(ADM, () => q(`select public.mark_invoice($1, true)`, [inv.id]))
const prof = (await q(`select plan, plan_until from public.profiles where id=$1`, [A]))[0]
ok(prof.plan === 'pro', 'admin bisa menandai lunas tagihan yang sempat dibatalkan')
ok(/sudah diproses/.test(await as(ADM, () => err(q(`select public.mark_invoice($1, false)`, [inv.id]))) ?? ''), 'tagihan lunas tidak bisa dibatalkan')
await as(ADM, () => q(`select public.admin_set_plan($1, 'free', 0)`, [A]))
ok(/dibayar sekali/.test((await as(A, () => q(`select public.check_voucher('', 'undangan', 12) r`)))[0].r.message ?? ''), 'paket sekali bayar menolak periode tahunan')
const inv2 = (await as(A, () => q(`select public.create_invoice('undangan', 1, 'manual', null) r`)))[0].r
ok(inv2.amount >= 79000 && inv2.amount < 80000, 'harga paket Undangan Rp79.000 + kode unik')
await as(ADM, () => q(`select public.mark_invoice($1, true)`, [inv2.id]))
const days = (await q(`select extract(day from plan_until - now())::int d, plan from public.profiles where id=$1`, [A]))[0]
ok(days.plan === 'undangan' && days.d >= 179 && days.d <= 180, `paket sekali bayar aktif ${days.d} hari`)

console.log('\n[Masa coba]')
await db.exec(`insert into auth.users (id, email) values ('${B}', 'b@x.com')`)
await as(B, () => q(`select public.start_trial()`))
const pb = (await q(`select plan, trial_used, extract(day from plan_until - now())::int d from public.profiles where id=$1`, [B]))[0]
ok(pb.plan === 'pro' && pb.trial_used && pb.d >= 13, 'masa coba Pro 14 hari aktif')
ok(/sudah pernah/.test(await as(B, () => err(q(`select public.start_trial()`))) ?? ''), 'masa coba hanya sekali')
await as(B, () => q(`update public.profiles set trial_used=false, plan='bisnis' where id=$1`, [B]))
const pb2 = (await q(`select plan, trial_used from public.profiles where id=$1`, [B]))[0]
ok(pb2.trial_used === true && pb2.plan === 'pro', 'pengguna tidak bisa mereset masa coba / mengubah paket')
await as(B, () => q(`update public.profiles set brand='{"name":"Toko B","primary":"#ff0000"}'::jsonb, notify='{"email":"b@x.com","onLead":true}'::jsonb where id=$1`, [B]))
ok((await q(`select brand->>'name' n from public.profiles where id=$1`, [B]))[0].n === 'Toko B', 'merek & notifikasi tersimpan')

console.log('\n[Tim]')
ok(/penuh/.test(await as(A, () => err(q(`select public.invite_member('b@x.com', 'editor')`))) ?? ''), 'paket tanpa kursi tim tidak bisa mengundang')
await as(ADM, () => q(`select public.admin_set_plan($1, 'bisnis', 30)`, [A]))
await as(A, () => q(`select public.invite_member('B@X.com', 'viewer')`))
ok((await q(`select status from public.team_members where owner_id=$1`, [A]))[0].status === 'active', 'undangan ke pengguna terdaftar langsung aktif')
ok((await as(B, () => q(`select count(*)::int n from public.pages where owner_id=$1`, [A])))[0].n === 1, 'viewer bisa melihat halaman pemilik')
await as(B, () => q(`update public.pages set title='diubah viewer' where owner_id=$1`, [A]))
ok((await q(`select title from public.pages where id=$1`, [page.id]))[0].title === 'Kopi', 'viewer tidak bisa mengubah halaman')
ok(/tidak ditemukan/.test(await as(B, () => err(q(`select public.publish_page($1)`, [page.id]))) ?? ''), 'viewer tidak bisa menerbitkan')
await as(A, () => q(`select public.invite_member('b@x.com', 'editor')`))
await as(B, () => q(`update public.pages set title='diubah editor' where owner_id=$1`, [A]))
ok((await q(`select title from public.pages where id=$1`, [page.id]))[0].title === 'diubah editor', 'editor bisa mengubah halaman pemilik')
ok(!!(await as(B, () => q(`select public.publish_page($1) r`, [page.id])))[0].r, 'editor bisa menerbitkan')
await as(B, () => q(`delete from public.pages where id=$1`, [page.id]))
ok((await q(`select count(*)::int n from public.pages where id=$1`, [page.id]))[0].n === 1, 'editor tidak bisa menghapus halaman pemilik')
ok((await as(B, () => q(`select * from public.my_workspaces()`)))[0]?.owner_id === A, 'my_workspaces menampilkan ruang kerja tim')
await db.exec(`insert into auth.users (id, email) values ('44444444-4444-4444-4444-444444444444', 'c@x.com')`)
ok((await as('44444444-4444-4444-4444-444444444444', () => q(`select count(*)::int n from public.pages where owner_id=$1`, [A])))[0].n === 0, 'orang luar tidak bisa melihat halaman')
await as(A, () => q(`select public.invite_member('baru@x.com', 'editor')`))
await db.exec(`insert into auth.users (id, email) values ('55555555-5555-5555-5555-555555555555', 'Baru@x.com')`)
ok((await q(`select status from public.team_members where email='baru@x.com'`))[0].status === 'active', 'undangan aktif otomatis saat pengguna baru mendaftar')

console.log('\n[Template pribadi]')
await as(B, () => q(`insert into public.user_templates (owner_id, name, content) values ($1, 'Tpl tim', '{}')`, [A]))
ok((await as(A, () => q(`select count(*)::int n from public.user_templates`)))[0].n === 1, 'editor tim menyimpan template ke ruang kerja pemilik')

console.log('\n[Lead, notifikasi, laporan]')
await db.exec(`update public.platform_secrets set notify_url='https://fn/notify-lead', notify_secret='s3cret' where id=1;
update public.profiles set notify='{"email":"a@x.com","onLead":true,"onOrder":true}'::jsonb where id='${A}';`)
await as(null, () => q(`select public.submit_lead($1, '{"nama":"Budi","_type":"order","total":"Rp95.000"}'::jsonb, 'instagram')`, [page.id]))
const calls = await q(`select url, body, headers from net.calls`)
ok(calls.some((c) => c.url === 'https://fn/notify-lead' && c.body.kind === 'order' && c.headers['x-notify-secret'] === 's3cret'), 'pesanan memicu notifikasi ke Edge Function')
ok((await as(null, () => err(q(`select * from public.platform_secrets`)))) !== null || (await as(null, () => q(`select count(*)::int n from public.platform_secrets`)))[0].n === 0, 'rahasia platform tidak bisa dibaca anon')
ok((await as(A, () => q(`select count(*)::int n from public.platform_secrets`)))[0].n === 0, 'rahasia platform tidak bisa dibaca pengguna')
await as(null, () => q(`select public.report_page($1, 'Penipuan / phishing', 'menyamar bank', '')`, [page.id]))
ok((await as(A, () => q(`select count(*)::int n from public.abuse_reports`)))[0].n === 0, 'pengguna biasa tidak bisa melihat laporan')
const reps = await as(ADM, () => q(`select * from public.admin_list_reports()`))
ok(reps.length === 1 && reps[0].page_slug === 'kopi-enak', 'admin melihat laporan')
await as(ADM, () => q(`select public.admin_resolve_report($1, true)`, [reps[0].id]))
ok((await q(`select published from public.pages where id=$1`, [page.id]))[0].published === false, 'admin menurunkan halaman yang dilaporkan')

console.log('\n[Pengaturan admin]')
await as(ADM, () => q(`select public.admin_save_settings('{"trial_days":7,"trial_plan":"bisnis"}'::jsonb)`))
const st = (await q(`select trial_days, trial_plan from public.platform_settings`))[0]
ok(st.trial_days === 7 && st.trial_plan === 'bisnis', 'admin mengubah masa coba')
ok(/Khusus admin/.test(await as(A, () => err(q(`select public.admin_save_settings('{"trial_days":60}'::jsonb)`))) ?? ''), 'non-admin tidak bisa mengubah pengaturan')

console.log('\n[Anti-spam (v9 tahap 1)]')
await db.exec(`update public.pages set published = true where id = '${page.id}'`)
const leadCount = async () => (await q(`select count(*)::int n from public.leads where page_id=$1`, [page.id]))[0].n
const setIp = (ip) => db.exec(`select set_config('request.headers', '${ip ? JSON.stringify({ 'x-forwarded-for': ip + ', 10.0.0.1' }) : ''}', false)`)
const submit = (data) => as(null, () => q(`select public.submit_lead($1, $2::jsonb, 'langsung')`, [page.id, JSON.stringify(data)]))
let n0 = await leadCount()
await submit({ nama: 'Bot', _hp: 'http://spam' })
ok(await leadCount() === n0, 'kolom jebakan terisi → kiriman dibuang diam-diam')
await submit({ nama: 'Bot cepat', _t: '400' })
ok(await leadCount() === n0, 'formulir dikirim < 1,5 detik → dibuang')
await submit({ nama: 'Manusia', _t: '8000', _ts: 'tok' })
const last = (await q(`select data from public.leads where page_id=$1 order by created_at desc limit 1`, [page.id]))[0].data
ok(await leadCount() === n0 + 1 && last.nama === 'Manusia' && !('_t' in last) && !('_ts' in last), 'kiriman manusia diterima, kolom teknis dibuang')
await setIp('9.9.9.9')
for (let i = 0; i < 15; i++) await submit({ nama: 'Pengunjung ' + i, _t: '5000' })
ok(/jaringan Anda/.test(await err(submit({ nama: 'Ke-16', _t: '5000' })) ?? ''), 'kiriman ke-16 dari satu jaringan dalam 10 menit ditolak')
await setIp('8.8.4.4')
ok(await err(submit({ nama: 'Jaringan lain', _t: '5000' })) === null, 'jaringan lain tetap bisa mengirim')
ok((await q(`select count(*)::int n from public.submit_throttle where key like '%9.9.9.9%'`))[0].n === 0, 'IP tidak disimpan mentah (hanya hash)')
await setIp('7.7.7.7')
for (let i = 0; i < 15; i++) await as(null, () => q(`select public.submit_wish($1, 'Tamu', 'Selamat')`, [page.id]))
ok(/jaringan Anda/.test(await as(null, () => err(q(`select public.submit_wish($1, 'Tamu', 'Selamat')`, [page.id]))) ?? ''), 'ucapan tamu juga dibatasi per jaringan')
await setIp('6.6.6.6')
await as(ADM, () => q(`select public.admin_save_settings('{"turnstile_required":true}'::jsonb)`))
ok(/Verifikasi anti-spam/.test(await err(submit({ nama: 'Tanpa captcha', _t: '5000' })) ?? ''), 'Turnstile wajib → kiriman langsung ke database ditolak')
ok(/permission denied/.test(await as(null, () => err(q(`select public.submit_lead_verified($1, '{"nama":"x"}'::jsonb, '', '1.1.1.1')`, [page.id]))) ?? ''), 'pengunjung tidak bisa memanggil jalur terverifikasi')
await setIp('')
n0 = await leadCount()
await db.exec(`set role service_role`)
await q(`select public.submit_lead_verified($1, '{"nama":"Lewat Turnstile","_t":"6000","_ts":"x"}'::jsonb, 'instagram', '5.5.5.5')`, [page.id])
await db.exec(`reset role`)
ok(await leadCount() === n0 + 1, 'Edge Function (service_role) bisa mengirim setelah token diverifikasi')
ok((await q(`select current_setting('lk.captcha', true) v`))[0].v !== 'ok', 'izin captcha tidak tertinggal setelah dipakai')
await as(ADM, () => q(`select public.admin_save_settings('{"turnstile_required":false}'::jsonb)`))

console.log('\n[Gaya merek, komentar, review (v9 tahap 4)]')
await db.exec(`update public.profiles set brand = '{"primary":"#123456","font":"Poppins","buttonShape":"pill","accent":"#ff0000"}' where id = '${A}'`)
await db.exec(`update public.pages set content = jsonb_set(content, '{theme}', coalesce(content->'theme', '{}'::jsonb) || '{"followBrand":true}') where id = '${page.id}'`)
const pubBefore = (await q(`select published_content->'theme'->>'primary' p from public.pages where id=$1`, [page.id]))[0].p
const nApplied = (await as(A, () => q(`select public.apply_brand_style() n`)))[0].n
const th = (await q(`select content->'theme' t from public.pages where id=$1`, [page.id]))[0].t
ok(nApplied === 1 && th.primary === '#123456' && th.font === 'Poppins' && th.button?.shape === 'pill' && th.colors?.accent === '#ff0000', 'gaya merek diterapkan ke halaman yang mengikutinya')
ok((await q(`select published_content->'theme'->>'primary' p from public.pages where id=$1`, [page.id]))[0].p === pubBefore, 'versi terbit yang belum mengikuti merek tidak diubah')
await as(A, () => q(`select public.publish_page($1)`, [page.id]))
await db.exec(`update public.profiles set brand = brand || '{"primary":"#654321"}' where id = '${A}'`)
await as(A, () => q(`select public.apply_brand_style()`))
ok((await q(`select published_content->'theme'->>'primary' p from public.pages where id=$1`, [page.id]))[0].p === '#654321', 'ganti merek → halaman terbit ikut berubah tanpa terbit ulang')
ok((await as(B, () => q(`select public.apply_brand_style() n`)))[0].n === 0, 'pengguna lain tidak bisa mengubah halaman pemilik lewat merek')

await db.exec(`update public.profiles set require_review = true where id = '${A}'`)
await db.exec(`update public.team_members set role = 'editor' where owner_id = '${A}' and lower(email) = 'b@x.com'`)
ok(/persetujuan pemilik/.test(await as(B, () => err(q(`select public.publish_page($1)`, [page.id]))) ?? ''), 'review wajib → editor tidak bisa langsung menerbitkan')
ok(/persetujuan pemilik/.test(await as(B, () => err(q(`select public.schedule_page($1, now() + interval '1 day')`, [page.id]))) ?? ''), 'review wajib → editor juga tidak bisa menjadwalkan terbit')
await as(B, () => q(`select public.request_review($1, 'Mohon dicek')`, [page.id]))
ok(!!(await q(`select review_requested_at from public.pages where id=$1`, [page.id]))[0].review_requested_at, 'editor mengajukan halaman untuk terbit')
ok((await q(`select count(*)::int n from public.page_comments where page_id=$1 and kind='review'`, [page.id]))[0].n === 1, 'ajuan tercatat di komentar')
await as(A, () => q(`select public.publish_page($1)`, [page.id]))
ok(!(await q(`select review_requested_at from public.pages where id=$1`, [page.id]))[0].review_requested_at, 'pemilik menerbitkan → ajuan selesai')
ok(/pemilik/.test(await as(B, () => err(q(`select public.return_review($1, 'x')`, [page.id]))) ?? ''), 'hanya pemilik yang bisa mengembalikan ajuan')

await as(B, () => q(`insert into public.page_comments (page_id, owner_id, block_id, author_id, author_name, body) values ($1, $2, 'b1', $3, 'Budi', 'Ganti foto hero')`, [page.id, A, B]))
ok((await as(A, () => q(`select count(*)::int n from public.page_comments where block_id='b1'`)))[0].n === 1, 'komentar anggota tim terbaca pemilik')
ok(!!(await as(B, () => err(q(`insert into public.page_comments (page_id, owner_id, author_id, author_name, body) values ($1, $2, $3, 'Palsu', 'x')`, [page.id, A, A])))), 'tidak bisa berkomentar atas nama orang lain')
await db.exec(`update public.team_members set role = 'viewer' where owner_id = '${A}' and lower(email) = 'b@x.com'`)
ok(await as(B, () => err(q(`insert into public.page_comments (page_id, owner_id, author_id, author_name, body) values ($1, $2, $3, 'Budi', 'Viewer berkomentar')`, [page.id, A, B]))) === null, 'anggota "Lihat saja" boleh berkomentar')
ok((await as(null, () => q(`select count(*)::int n from public.page_comments`)))[0].n === 0, 'pengunjung tanpa login tidak bisa membaca komentar')
const tok = (await q(`select preview_token t from public.pages where id=$1`, [page.id]))[0].t
ok(/tidak berlaku/.test(await as(null, () => err(q(`select public.add_review_comment('kopi', '00000000-0000-0000-0000-000000000000', null, 'Klien', 'x')`))) ?? ''), 'tautan review dengan token salah ditolak')
const slugNow = (await q(`select slug from public.pages where id=$1`, [page.id]))[0].slug
await as(null, () => q(`select public.add_review_comment($1, $2, 'b1', 'Pak Andi', 'Warna tombol kurang kontras')`, [slugNow, tok]))
await as(null, () => q(`select public.add_review_comment($1, $2, null, 'Pak Andi', '', 'approval')`, [slugNow, tok]))
const rc = (await as(null, () => q(`select public.review_comments($1, $2) j`, [slugNow, tok])))[0].j
ok(rc.some((c) => c.author_name === 'Pak Andi (klien)' && c.kind === 'approval'), 'klien bisa berkomentar & menyetujui lewat tautan review')
ok(rc.every((c) => c.author_name.endsWith('(klien)')), 'diskusi internal tim tidak terlihat oleh klien')
await db.exec(`update public.profiles set require_review = false where id = '${A}'`)


console.log('\n[Tahap 5 · media]')
const OLD = 'https://x.supabase.co/storage/v1/object/public/media/a/foto.jpg', NEW = 'https://media.example.com/a/foto.webp'
await db.exec(`update public.pages set content = jsonb_set(content, '{lkTestImg}', to_jsonb('${OLD}'::text)),
  published_content = jsonb_set(coalesce(published_content, content), '{lkTestImg}', to_jsonb('${OLD}'::text)) where id = '${page.id}'`)
await q(`insert into public.media (owner_id, url, path, name, size) values ($1, $2, 'a/foto.jpg', 'foto.jpg', 1000)`, [A, OLD])
ok((await q(`select storage from public.media where url=$1`, [OLD]))[0].storage === 'supabase', 'file lama tercatat di Supabase Storage')
ok(!!(await err(q(`update public.media set storage='s3' where url=$1`, [OLD]))), 'jenis penyimpanan dibatasi (supabase/r2)')
ok(!!(await err(as(A, () => q(`select public.replace_media_url($1, $2, $3)`, [A, OLD, NEW])))), 'pengguna biasa tidak bisa mengganti URL massal')
await db.exec('set role service_role')
const changed = (await q(`select public.replace_media_url($1, $2, $3) n`, [B, OLD, NEW]))[0].n
await db.exec('reset role')
ok(changed === 0, 'penggantian URL hanya untuk pemilik yang benar')
await db.exec('set role service_role')
const n5 = (await q(`select public.replace_media_url($1, $2, $3) n`, [A, OLD, NEW]))[0].n
await db.exec('reset role')
const pg5 = (await q(`select content->>'lkTestImg' c, published_content->>'lkTestImg' p from public.pages where id=$1`, [page.id]))[0]
ok(n5 >= 1 && pg5.c === NEW && pg5.p === NEW, 'migrasi ke R2 mengganti URL di draf & versi terbit')
ok(!!(await err(as(A, () => q(`select public.admin_media_stats()`)))), 'statistik penyimpanan khusus admin')
const ms = (await as(ADM, () => q(`select public.admin_media_stats() s`)))[0].s
ok(ms.supabase_files >= 1 && ms.r2_files === 0, 'statistik penyimpanan menghitung file per tempat')


console.log('\n[Tahap 6 · situs multi-halaman, koleksi, sitemap]')
await as(ADM, () => q(`select public.admin_set_plan($1, 'bisnis', 30)`, [A]))
await db.exec(`update public.pages set published = true, custom_domain = null, published_content = coalesce(published_content, content) where id = '${page.id}'`)
const sub = (vals) => as(A, () => q(`insert into public.pages (owner_id, title, slug, content, parent_id, sub_path) values ($1, $2, $3, '{"blocks":[]}', $4, $5) returning *`, [A, ...vals]))
const s1 = (await sub(['Tentang', 'kopi-enak--tentang', page.id, 'tentang']))[0]
ok(!!s1 && s1.sub_path === 'tentang', 'subhalaman /tentang dibuat')
ok(/huruf kecil/.test(await err(sub(['X', 'kopi-enak--x1', page.id, 'Tentang Kami'])) ?? ''), 'alamat subhalaman divalidasi')
ok(/tidak tersedia/.test(await err(sub(['X', 'kopi-enak--x2', page.id, 'api'])) ?? ''), 'alamat terlarang (/api) ditolak')
ok(!!(await err(sub(['X', 'kopi-enak--x3', page.id, 'tentang']))), 'alamat ganda dalam satu situs ditolak')
ok(/tidak bisa punya subhalaman/.test(await err(sub(['X', 'kopi-enak--x4', s1.id, 'lagi'])) ?? ''), 'subhalaman bertingkat ditolak')
const cntRoot = (await q(`select count(*)::int n from public.pages where owner_id=$1 and parent_id is null`, [A]))[0].n
ok(cntRoot >= 1, 'subhalaman tidak dihitung sebagai landing page')
await db.exec(`insert into auth.users (id, email) values ('66666666-6666-6666-6666-666666666666', 'c5@x.com')`)
const C = '66666666-6666-6666-6666-666666666666'
ok(!!(await as(C, () => err(q(`insert into public.pages (owner_id, title, slug, content, parent_id, sub_path) values ($1,'x','c-x','{}',$2,'curi')`, [C, page.id])))), 'tidak bisa menempel subhalaman ke situs orang lain')
await as(C, () => q(`insert into public.pages (owner_id, title, slug, content) values ($1,'C','punya-c','{"blocks":[]}')`, [C]))
const pc = (await q(`select id from public.pages where slug='punya-c'`))[0]
ok(/Batas subhalaman/.test(await as(C, () => err(q(`insert into public.pages (owner_id, title, slug, content, parent_id, sub_path) values ($1,'x','punya-c--a','{}',$2,'a')`, [C, pc.id]))) ?? ''), 'paket Gratis: subhalaman terkunci')
ok((await as(null, () => q(`select public.get_public_subpage('kopi-enak', null, 'tentang') r`)))[0].r === null, 'subhalaman draf tidak tampil')
await db.exec(`update public.pages set published = true, published_content = content where id = '${s1.id}'`)
const sp = (await as(null, () => q(`select public.get_public_subpage('kopi-enak', null, 'tentang') r`)))[0].r
ok(sp?.page?.title === 'Tentang' && sp.site.pages.some((x) => x.path === 'tentang'), 'subhalaman terbit tampil + menu situs')
ok((await as(null, () => q(`select public.get_public_page('kopi-enak--tentang', null) r`)))[0].r === null, 'slug internal subhalaman tidak bisa dibuka langsung')
const rootP = (await as(null, () => q(`select public.get_public_page('kopi-enak', null) r`)))[0].r
ok(rootP.site.pages.length === 1 && rootP.site.root_slug === 'kopi-enak', 'halaman utama membawa daftar subhalaman')
const col = (await q(`insert into public.collections (owner_id, name, slug, fields) values ($1, 'Blog', 'blog', '[{"key":"judul","label":"Judul","type":"text"}]') returning id`, [A]))[0]
await q(`insert into public.entries (collection_id, owner_id, slug, data, status) values ($1,$2,'kopi-gayo','{"judul":"Kopi Gayo"}','published'),($1,$2,'kopi-toraja','{"judul":"Kopi Toraja"}','published'),($1,$2,'draf','{"judul":"Draf"}','draft')`, [col.id, A])
const ci = (await as(null, () => q(`select public.get_public_collection('kopi-enak', null, 'blog', 1, null) r`)))[0].r
ok(ci.total === 2 && ci.entries.length === 2, 'halaman daftar /blog hanya entri terbit')
const cq = (await as(null, () => q(`select public.get_public_collection('kopi-enak', null, 'blog', 1, 'toraja') r`)))[0].r
ok(cq.total === 1 && cq.entries[0].slug === 'kopi-toraja', 'pencarian di halaman daftar')
const sm = (await as(null, () => q(`select public.public_sitemap('kopi-enak', null) r`)))[0].r
const paths = sm.urls.map((u) => u.path)
ok(paths.includes('') && paths.includes('/tentang') && paths.includes('/blog') && paths.includes('/blog/kopi-gayo') && !paths.includes('/blog/draf'), `sitemap situs: ${paths.join(' ')}`)
await db.exec(`update public.pages set published_content = jsonb_set(published_content, '{seo}', '{"noindex":true}') where id = '${page.id}'`)
ok((await as(null, () => q(`select public.public_sitemap('kopi-enak', null) r`)))[0].r.noindex === true, 'halaman noindex → sitemap kosong')
ok(!(await as(null, () => q(`select public.platform_sitemap() r`)))[0].r.some((x) => x.slug === 'kopi-enak'), 'sitemap utama melewati halaman noindex')
await db.exec(`update public.pages set published_content = published_content - 'seo' where id = '${page.id}'`)
ok((await as(null, () => q(`select public.platform_sitemap() r`)))[0].r.some((x) => x.slug === 'kopi-enak'), 'sitemap utama memuat halaman publik')


console.log('\n[Tahap 8 · bisnis]')
ok(!!(await err(as(A, () => q(`select public.admin_overview()`)))), 'ringkasan bisnis khusus admin')
const ov = (await as(ADM, () => q(`select public.admin_overview() r`)))[0].r
ok(ov.users_total >= 3 && ov.revenue_12m.length === 12 && ov.signups_12w.length === 12, `ringkasan: ${ov.users_total} pengguna, 12 bulan pendapatan, 12 minggu pendaftaran`)
ok(typeof ov.mrr === 'number' && ov.paying >= 1 && ov.revenue_this_month > 0, `MRR ${ov.mrr}, ${ov.paying} pelanggan berbayar, pendapatan bulan ini ${ov.revenue_this_month}`)
await as(ADM, () => q(`select public.admin_save_settings('{"billing_name":"PT Lamankit Digital","billing_tax_id":"01.234.567.8-901.000"}')`))
const bs = (await q(`select billing_name, billing_tax_id, trial_days from public.platform_settings`))[0]
ok(bs.billing_name === 'PT Lamankit Digital' && bs.billing_tax_id.startsWith('01.') && bs.trial_days >= 0, 'identitas penagih tersimpan tanpa mengubah pengaturan lain')
ok(!!(await err(as(A, () => q(`select public.admin_save_settings('{"billing_name":"x"}')`)))), 'hanya admin yang mengubah identitas penagih')


console.log('\n[Tahap 9 · referral, kunci bagian, template komunitas]')
const D = '77777777-7777-7777-7777-777777777777', E = '88888888-8888-8888-8888-888888888888'
await db.exec(`insert into auth.users (id, email) values ('${D}', 'd@x.com'), ('${E}', 'e@x.com')`)
const refA = (await as(A, () => q(`select public.my_referral() r`)))[0].r
ok(/^[a-f0-9]{7}$/.test(refA.code) && refA.reward_days === 30, `kode referral dibuat: ${refA.code}`)
ok((await as(A, () => q(`select public.my_referral() r`)))[0].r.code === refA.code, 'kode referral tetap sama')
ok((await as(A, () => q(`select public.claim_referral($1) r`, [refA.code])))[0].r === false, 'tidak bisa memakai kode sendiri')
ok((await as(D, () => q(`select public.claim_referral($1) r`, [refA.code.toUpperCase()])))[0].r === true, 'pengguna baru memakai kode referral')
ok((await as(D, () => q(`select public.claim_referral($1) r`, [refA.code])))[0].r === false, 'kode referral hanya sekali')
await as(D, () => q(`update public.profiles set bonus_days = 999, referred_by = null where id = $1`, [D]))
const dp = (await q(`select bonus_days, referred_by from public.profiles where id=$1`, [D]))[0]
ok(dp.bonus_days === 0 && dp.referred_by === A, 'pengguna tidak bisa mengubah bonus/pengajaknya sendiri')
const untilA0 = (await q(`select plan_until from public.profiles where id=$1`, [A]))[0].plan_until
const invD = (await as(D, () => q(`select public.create_invoice('pro', 1, 'manual', null) r`)))[0].r
await as(ADM, () => q(`select public.mark_invoice($1, true)`, [invD.id]))
const untilA1 = (await q(`select plan_until from public.profiles where id=$1`, [A]))[0].plan_until
ok(Math.round((new Date(untilA1) - new Date(untilA0)) / 864e5) === 30, 'pembayaran pertama teman → masa aktif pengajak +30 hari')
const invD2 = (await as(D, () => q(`select public.create_invoice('pro', 1, 'manual', null) r`)))[0].r
await as(ADM, () => q(`select public.mark_invoice($1, true)`, [invD2.id]))
ok((await q(`select count(*)::int n from public.referral_rewards where referrer=$1`, [A]))[0].n === 1, 'hadiah hanya untuk pembayaran pertama')
const refC = (await as(C, () => q(`select public.my_referral() r`)))[0].r
await as(E, () => q(`select public.claim_referral($1)`, [refC.code]))
const invE = (await as(E, () => q(`select public.create_invoice('pro', 1, 'manual', null) r`)))[0].r
await as(ADM, () => q(`select public.mark_invoice($1, true)`, [invE.id]))
ok((await q(`select bonus_days from public.profiles where id=$1`, [C]))[0].bonus_days === 30, 'pengajak tanpa paket berbayar: bonus disimpan')
const invC = (await as(C, () => q(`select public.create_invoice('pro', 1, 'manual', null) r`)))[0].r
await as(ADM, () => q(`select public.mark_invoice($1, true)`, [invC.id]))
const cp = (await q(`select bonus_days, extract(day from plan_until - now())::int d from public.profiles where id=$1`, [C]))[0]
ok(cp.bonus_days === 0 && cp.d >= 59, `bonus dipakai saat pengajak berlangganan (${cp.d} hari)`)
ok((await as(C, () => q(`select public.my_referral() r`)))[0].r.days_earned === 30, 'statistik hari yang didapat')

// kunci bagian (B = editor tim A)
await db.exec(`update public.team_members set role = 'editor' where owner_id = '${A}' and lower(email) = 'b@x.com'`)
await db.exec(`update public.pages set content = jsonb_set(content, '{blocks}', '[{"id":"k1","type":"hero","locked":true,"props":{"title":"Desain agensi"}},{"id":"k2","type":"text","props":{"title":"Bebas"}}]') where id = '${page.id}'`)
ok(/dikunci pemilik/.test(await as(B, () => err(q(`update public.pages set content = jsonb_set(content, '{blocks,0,props,title}', '"diubah klien"') where id=$1`, [page.id]))) ?? ''), 'anggota tim tidak bisa mengubah bagian terkunci')
ok(/dikunci pemilik/.test(await as(B, () => err(q(`update public.pages set content = jsonb_set(content, '{blocks}', (content->'blocks') - 0) where id=$1`, [page.id]))) ?? ''), 'anggota tim tidak bisa menghapus bagian terkunci')
ok(!(await as(B, () => err(q(`update public.pages set content = jsonb_set(content, '{blocks,1,props,title}', '"diubah klien"') where id=$1`, [page.id])))), 'bagian lain tetap bisa diubah anggota tim')
ok(/Hanya pemilik/.test(await as(B, () => err(q(`update public.pages set content = jsonb_set(content, '{blocks,1,locked}', 'true') where id=$1`, [page.id]))) ?? ''), 'anggota tim tidak bisa mengunci bagian')
ok(!(await as(A, () => err(q(`update public.pages set content = jsonb_set(content, '{blocks,0,props,title}', '"diubah pemilik"') where id=$1`, [page.id])))), 'pemilik tetap bisa mengubah bagian terkunci')
ok((await q(`select public.plan_has($1, 'agency') r`, [A]))[0].r === false && (await q(`select count(*)::int n from public.plans where id='agensi' and agency`))[0].n === 1, 'paket Agensi tersedia dengan fitur agensi')

// galeri template komunitas
const tpl = (await as(A, () => q(`insert into public.user_templates (owner_id, name, content) values ($1, 'Kafe kece', '{"seo":{"title":"Kafe","whatsapp":"6281111"},"tracking":{"metaPixel":"123"},"headCode":"<script>x</script>","blocks":[]}') returning id`, [A])))[0]
ok((await as(null, () => q(`select public.list_community_templates(null, null) r`)))[0].r.length === 0, 'template pribadi tidak tampil di galeri')
ok(!!(await as(B, () => err(q(`select public.share_template($1, true)`, [tpl.id])))), 'hanya pemilik yang bisa membagikan template')
await as(A, () => q(`select public.share_template($1, true, 'Untuk kedai kopi', 'bisnis', 'Studio A')`, [tpl.id]))
const gal = (await as(null, () => q(`select public.list_community_templates('bisnis', 'kopi') r`)))[0].r
ok(gal.length === 1 && gal[0].author_name === 'Studio A', 'template dibagikan tampil di galeri (filter & cari)')
ok(!gal[0].content.tracking && !gal[0].content.headCode && gal[0].content.seo.whatsapp === '' && gal[0].content.seo.title === 'Kafe', 'salinan publik bersih dari nomor WA, piksel, dan kode head')
const used = (await as(D, () => q(`select public.use_community_template($1) r`, [tpl.id])))[0].r
ok(!!used.blocks && (await q(`select uses from public.user_templates where id=$1`, [tpl.id]))[0].uses === 1, 'memakai template menambah hitungan')
await as(ADM, () => q(`select public.admin_hide_template($1, true)`, [tpl.id]))
ok((await as(null, () => q(`select public.list_community_templates(null, null) r`)))[0].r.length === 0, 'admin bisa menyembunyikan template')

// halaman berkata sandi
const lk = (await q(`select id, slug, owner_id from public.pages where published and parent_id is null limit 1`))[0]
const ownerOf = lk.owner_id
ok(!!(await as(D, () => err(q(`select public.set_page_password($1, 'rahasia')`, [lk.id])))), 'orang lain tidak bisa memasang kata sandi')
await as(ownerOf, () => q(`select public.set_page_password($1, 'rahasia')`, [lk.id]))
const locked = (await as(null, () => q(`select public.get_public_page($1) r`, [lk.slug])))[0].r
ok(locked.locked === true && locked.page.content.blocks.length === 0 && locked.page.content.seo.noindex === true, 'halaman terkunci: tanpa isi & tidak diindeks')
ok((await as(null, () => q(`select public.get_public_page($1, null, 'salah') r`, [lk.slug])))[0].r.locked === true, 'sandi salah tetap terkunci')
const open = (await as(null, () => q(`select public.get_public_page($1, null, 'rahasia') r`, [lk.slug])))[0].r
ok(!open.locked && Array.isArray(open.page.content.blocks), 'sandi benar membuka halaman')
ok(!JSON.stringify(locked).includes('$2'), 'hash sandi tidak pernah dikirim ke pengunjung')
await as(ownerOf, () => q(`select public.set_page_password($1, '')`, [lk.id]))
ok(!(await as(null, () => q(`select public.get_public_page($1) r`, [lk.slug])))[0].r.locked, 'kata sandi bisa dilepas')
ok((await q(`select public.lead_file_page_ok($1) r`, [`${lk.id}/x.pdf`]))[0].r === true && (await q(`select public.lead_file_page_ok('00000000-0000-0000-0000-000000000000/x.pdf') r`))[0].r === false, 'unggah berkas hanya ke folder halaman yang terbit')

console.log('\n[Galeri Dibuat dengan Lamankit]')
const gp = (await as(D, () => q(`insert into public.pages (owner_id, title, slug, content) values ($1,'Kedai Galeri','kedai-galeri','{"blocks":[]}') returning id`, [D])))[0]
const pubC = (seo) => JSON.stringify({ seo: { title: 'Kedai Galeri', description: 'Kopi enak', ...seo }, blocks: [{ id: 'h', type: 'hero', props: { title: 'x' }, style: { bg: 'image', bgImage: 'https://img.test/hero.jpg' } }] })
await as(D, () => q(`update public.pages set published = true, published_at = now(), content = $2::jsonb, published_content = $2::jsonb where id = $1`, [gp.id, pubC({ gallery: true })]))
ok((await as(null, () => q(`select public.gallery_public() r`)))[0].r.length === 0, 'ikut serta saja belum tampil sebelum disetujui admin')
ok(!!(await as(D, () => err(q(`select public.admin_gallery_set($1, 'shown')`, [gp.id])))), 'pemilik tidak bisa menyetujui halamannya sendiri')
ok(!!(await as(D, () => err(q(`insert into public.gallery_entries (page_id, status) values ($1, 'shown')`, [gp.id])))), 'pemilik tidak bisa menulis langsung ke tabel galeri')
const al = (await as(ADM, () => q(`select public.admin_gallery_list() r`)))[0].r
ok(al.some((x) => x.id === gp.id && x.status === 'pending' && x.eligible === true && x.owner_email), 'admin melihat halaman yang ikut serta (status menunggu)')
await as(ADM, () => q(`select public.admin_gallery_set($1, 'shown', true, 1, 'Kuliner')`, [gp.id]))
let gl = (await as(null, () => q(`select public.gallery_public() r`)))[0].r
ok(gl.length === 1 && gl[0].title === 'Kedai Galeri' && gl[0].category === 'Kuliner' && gl[0].featured === true, 'disetujui admin → tampil di galeri publik')
ok(gl[0].image === 'https://img.test/hero.jpg', 'gambar kartu diambil dari latar hero bila tanpa gambar pratinjau')
ok(!JSON.stringify(gl).includes('owner') && !JSON.stringify(gl).includes('@'), 'galeri publik tidak membocorkan email pemilik')
await as(D, () => q(`update public.pages set published_content = $2::jsonb where id = $1`, [gp.id, pubC({ gallery: false })]))
ok((await as(null, () => q(`select public.gallery_public() r`)))[0].r.length === 0, 'pemilik mencabut izin → langsung hilang dari galeri')
await as(D, () => q(`update public.pages set published_content = $2::jsonb where id = $1`, [gp.id, pubC({ gallery: true, noindex: true })]))
ok((await as(null, () => q(`select public.gallery_public() r`)))[0].r.length === 0, 'halaman "sembunyikan dari Google" tidak tampil')
await as(D, () => q(`update public.pages set published_content = $2::jsonb where id = $1`, [gp.id, pubC({ gallery: true, ogImage: 'https://img.test/og.jpg' })]))
gl = (await as(null, () => q(`select public.gallery_public() r`)))[0].r
ok(gl.length === 1 && gl[0].image === 'https://img.test/og.jpg', 'gambar pratinjau link diutamakan')
await as(D, () => q(`select public.set_page_password($1, 'rahasia')`, [gp.id]))
ok((await as(null, () => q(`select public.gallery_public() r`)))[0].r.length === 0, 'halaman berkata sandi tidak tampil')
await as(D, () => q(`select public.set_page_password($1, '')`, [gp.id]))
await as(ADM, () => q(`select public.admin_gallery_set($1, 'hidden')`, [gp.id]))
ok((await as(null, () => q(`select public.gallery_public() r`)))[0].r.length === 0, 'admin bisa menyembunyikan lagi')

console.log(fails ? `\n✗ ${fails} uji gagal` : '\n✓ Semua uji lulus')
process.exit(fails ? 1 : 0)
