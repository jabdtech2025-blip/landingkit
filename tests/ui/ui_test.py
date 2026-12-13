"""Uji UI LandingKit (mode demo) dengan Playwright."""
import json, re, sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:4173'
OUT = 'tests/ui/shots'
fails = []
def ok(cond, msg):
    print(('  ✓ ' if cond else '  ✗ ') + msg)
    if not cond: fails.append(msg)

with sync_playwright() as p:
    br = p.chromium.launch(args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text and 'fonts.g' not in m.text else None)
    # blok jaringan eksternal (WhatsApp) agar tidak meninggalkan halaman
    ctx.route(re.compile(r'https://(wa\.me|api\.whatsapp\.com).*'), lambda r: r.fulfill(status=200, body='WA'))

    print('[Masuk & masa coba]')
    page.goto(f'{BASE}/masuk')
    page.fill('input[type=email]', 'rina@tokokue.id'); page.fill('input[type=password]', 'demo123')
    page.get_by_role('button', name=re.compile('Masuk')).last.click()
    page.wait_for_url(re.compile('/dashboard'))
    page.wait_for_timeout(800)
    ok(page.get_by_text(re.compile('Coba paket .* gratis 14 hari')).count() > 0, 'kartu masa coba tampil untuk pengguna Gratis')
    page.get_by_role('button', name='Mulai masa coba').click()
    page.wait_for_timeout(800)
    ok(page.get_by_text('Paket Pro').count() > 0, 'masa coba aktif → paket Pro')

    print('[Halaman baru]')
    page.get_by_role('button', name=re.compile('Halaman baru|Buat halaman pertama')).first.click()
    page.wait_for_timeout(1500)
    thumbs = page.locator('form [data-lk-root]').count()
    ok(thumbs >= 6, f'pratinjau template bergambar dirender ({thumbs})')
    page.screenshot(path=f'{OUT}/01-new-page.png')
    page.get_by_text('Restoran / Kafe').first.click()
    page.get_by_placeholder('mis. Toko Kue Rina').fill('Kedai Uji Maraton')
    page.get_by_placeholder('6281…').fill('6281399990000')
    page.get_by_placeholder('Kue rumahan tanpa pengawet').fill('Kopi & roti bakar')
    page.get_by_role('button', name='Buat & edit').click()
    page.wait_for_url(re.compile('/editor/'))
    page.wait_for_timeout(1500)

    print('[Kanvas desktop]')
    w = page.evaluate("document.querySelector('main > div').style.width")
    ok(w == '1280px', f'kanvas desktop selebar 1280px (diperkecil agar muat): {w}')
    desktop_nav = page.evaluate("[...document.querySelectorAll('[data-lk-root] header nav')].some(n => getComputedStyle(n).display !== 'none')")
    ok(desktop_nav, 'menu navigasi versi desktop tampil di pratinjau desktop')
    page.screenshot(path=f'{OUT}/02-editor-desktop.png')

    print('[Edit langsung]')
    h1 = page.locator('[data-lk-root] .lk-h1').first
    h1.click(); page.keyboard.press('Control+A'); page.keyboard.type('Judul Uji Baru'); page.keyboard.press('Enter')
    page.wait_for_timeout(500)
    txt = h1.inner_text()
    ok(txt.strip() == 'Judul Uji Baru', f'Enter menyelesaikan edit tanpa baris baru: {txt!r}')
    panel_val = page.locator('aside textarea').first.input_value() if page.locator('aside textarea').count() else ''
    ok('Judul Uji Baru' in panel_val, 'panel kanan ikut berubah')
    h1.click(); page.keyboard.press('End'); page.keyboard.press('Shift+Enter'); page.keyboard.type('Baris dua'); page.keyboard.press('Enter')
    page.wait_for_timeout(400)
    ok('\n' in h1.inner_text(), 'Shift+Enter membuat baris baru')

    print('[Pustaka section]')
    page.get_by_role('button', name='Tambah bagian').click()
    page.wait_for_timeout(1200)
    n = page.locator('.fixed [data-lk-root]').count()
    ok(n >= 6, f'pratinjau desain section dirender ({n})')
    page.screenshot(path=f'{OUT}/03-section-library.png')
    page.get_by_role('button', name=re.compile('Ajakan — gelap, tinggi')).click()
    page.wait_for_timeout(900)
    sel_visible = page.evaluate("""(() => { const el = document.querySelector('[data-block-id].outline-2, [data-block-id][class*="outline-indigo-500"]'); if (!el) return false; const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 })()""")
    ok(sel_visible, 'kanvas bergulir ke section baru')

    print('[Urutan blok: seret]')
    names = lambda: page.evaluate("[...document.querySelectorAll('aside [draggable=true] span.flex-1')].map(e => e.textContent)")
    before = names()
    items = page.locator('aside [draggable=true]')
    src = items.nth(len(before) - 2)  # blok sebelum footer (Ajakan)
    dst = items.nth(2)
    src.drag_to(dst, target_position={'x': 20, 'y': 4})
    page.wait_for_timeout(500)
    after = names()
    ok(after[2] == before[len(before) - 2] or after[1] == before[len(before) - 2], f'blok pindah ke posisi tujuan: {after[:4]}')
    ok(after[0] == 'Navigasi', 'navigasi tetap paling atas')

    print('[Pilih dari daftar → kanvas bergulir]')
    page.locator('aside [draggable=true]').filter(has_text='Kontak & Peta').click()
    page.wait_for_timeout(900)
    vis = page.evaluate("""(() => { const el = [...document.querySelectorAll('[data-block-id]')].find(e => e.className.includes('outline-indigo-500')); const r = el.getBoundingClientRect(); return r.top >= -5 && r.top < innerHeight * 0.6 })()""")
    ok(vis, 'blok yang dipilih muncul di kanvas')
    ok(page.locator('aside').nth(1).get_by_text('Kontak & Peta').count() > 0, 'panel properti tampil sekali (tanpa duplikat)')
    ok(page.evaluate("document.querySelectorAll('aside').length") == 2, 'hanya 2 panel samping di desktop')

    print('[Konversi]')
    page.get_by_role('button', name='Konversi').click()
    for t in ['Tombol WhatsApp melayang', 'Bar tombol menempel di bawah', 'Keranjang & pemesanan']:
        page.get_by_text(t).click()
    page.wait_for_timeout(500)
    ok(page.locator('[data-lk-root] a[aria-label="Chat WhatsApp"]').count() == 1, 'tombol WA melayang tampil di kanvas')
    ok(page.get_by_role('button', name=re.compile('Tambah ke keranjang')).count() >= 1, 'tombol katalog berubah jadi "Tambah ke keranjang"')
    page.screenshot(path=f'{OUT}/04-conversion.png')

    print('[Terbit + pemeriksaan]')
    page.get_by_role('button', name=re.compile('^Terbitkan')).first.click()
    page.wait_for_timeout(1500)
    ok(page.get_by_text('Periksa dulu sebelum terbit').count() > 0, 'daftar periksa muncul')
    page.screenshot(path=f'{OUT}/05-publish-check.png')
    issues = page.locator('.fixed li').all_inner_texts()
    print('    catatan:', [i.split('\n')[0][:70] for i in issues][:8])
    ok(any('Testimoni masih contoh' in i for i in issues), 'testimoni contoh template terdeteksi')
    page.get_by_role('button', name=re.compile('Tetap terbitkan|Terbitkan')).last.click()
    page.wait_for_timeout(1500)
    status = page.locator('header').first.inner_text()
    ok('● Live' in status and 'belum terbit' not in status, f'status Live akurat setelah terbit')

    print('[Halaman publik: keranjang]')
    slug = page.evaluate("JSON.parse(localStorage.getItem('landingkit-demo-v5')).pages.find(p => p.title === 'Kedai Uji Maraton').slug")
    pub = ctx.new_page()
    pub.on('pageerror', lambda e: errors.append('PUBLIC: ' + str(e)))
    pub.goto(f'{BASE}/p/{slug}')
    pub.wait_for_timeout(1500)
    og = pub.evaluate("document.querySelector('meta[property=\"og:title\"]')?.content")
    ok(og == 'Kedai Uji Maraton — Kopi & roti bakar', f'judul SEO dari isi cepat: {og!r}')
    pub.get_by_role('button', name=re.compile('Tambah ke keranjang')).first.click()
    pub.wait_for_timeout(400)
    ok(pub.get_by_text('Keranjang').count() > 0, 'panel keranjang terbuka')
    pub.fill('input[name=nama]', 'Pembeli Uji'); pub.fill('input[name=whatsapp]', '0812000111')
    pub.fill('textarea[name=alamat]', 'Jl. Uji 1'); pub.select_option('select[name=metode]', index=1)
    pub.screenshot(path=f'{OUT}/06-cart.png')
    pub.get_by_role('button', name='Pesan via WhatsApp').click()
    pub.wait_for_timeout(1500)
    lead = page.evaluate("JSON.parse(localStorage.getItem('landingkit-demo-v5')).leads.find(l => l.data._type === 'order')")
    ok(bool(lead) and lead['data'].get('nama') == 'Pembeli Uji', 'pesanan tercatat di Leads')
    ok(bool(lead) and lead['data'].get('total', '').startswith('Rp'), f"total pesanan dihitung: {lead and lead['data'].get('total')}")

    print('[Anchor tidak tertutup navbar]')
    pub2 = ctx.new_page(); pub2.set_viewport_size({'width': 390, 'height': 800})
    pub2.goto(f'{BASE}/p/{slug}'); pub2.wait_for_timeout(1200)
    pub2.locator('header button[aria-label=Menu]').first.click(); pub2.wait_for_timeout(200)
    href = pub2.locator('header nav.flex-col a').first.get_attribute('href')
    pub2.locator('header nav.flex-col a').first.click(); pub2.wait_for_timeout(1500)
    gap = pub2.evaluate("""(h) => [document.querySelector('[data-lk-sticky]').getBoundingClientRect().bottom, document.getElementById(h.slice(1)).getBoundingClientRect().top]""", href)
    ok(gap[1] >= gap[0] - 2, f'judul bagian di bawah navbar (navbar {gap[0]:.0f}px, bagian {gap[1]:.0f}px)')

    print('[Editor HP]')
    m = ctx.new_page(); m.set_viewport_size({'width': 390, 'height': 844})
    m.goto(page.url); m.wait_for_timeout(1500)
    m.locator('aside [draggable=true]').filter(has_text='Hero').click(); m.wait_for_timeout(500)
    sheet = m.locator('.fixed.inset-0 .rounded-t-2xl')
    ok(sheet.count() == 1 and sheet.is_visible(), 'panel blok muncul sebagai lembar dari bawah di HP')
    ok(m.locator('.fixed.inset-0 textarea').count() > 0, 'kolom isian bisa diedit di HP')
    m.screenshot(path=f'{OUT}/07-mobile-sheet.png')

    print('[Data rusak tidak bikin layar putih]')
    pid = page.url.split('/editor/')[1]
    page.evaluate("""(pid) => { const k='landingkit-demo-v5'; const db = JSON.parse(localStorage.getItem(k)); const p = db.pages.find(x => x.id === pid);
      p.content.theme.spacing = 'relaxed'; p.content.theme.radius = 'gede'; p.content.blocks.push({ id: 'x', type: 'blok-aneh', props: {} }); p.content.blocks.push({ id: p.content.blocks[1].id, type: 'cta', props: { title: 123 } });
      localStorage.setItem(k, JSON.stringify(db)) }""", pid)
    page.reload(); page.wait_for_timeout(2000)
    ok(page.locator('[data-lk-root]').count() > 0, 'editor tetap terbuka dengan data rusak')

    ok(not errors, 'tidak ada error JavaScript' + ('' if not errors else f': {errors[:3]}'))
    br.close()

print(f"\n{'✗ %d gagal' % len(fails) if fails else '✓ Semua uji UI lulus'}")
sys.exit(1 if fails else 0)
