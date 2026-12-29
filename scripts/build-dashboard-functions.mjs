#!/usr/bin/env node
/**
 * Membuat versi SATU FILE dari Edge Function yang perlu di-deploy lewat Supabase Dashboard
 * (Edge Functions → Deploy a new function → Via Editor), tanpa Supabase CLI.
 *
 * Editor Dashboard tidak bisa membaca impor ke folder lain (`../_shared/...`), jadi kode bersama
 * disisipkan langsung ke tiap file. Sumber aslinya tetap di supabase/functions/<nama>/index.ts.
 *
 *   node scripts/build-dashboard-functions.mjs          → tulis ulang supabase/dashboard/*.ts
 *   node scripts/build-dashboard-functions.mjs --check  → gagal bila file dashboard tidak sama dengan sumbernya
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FN_DIR = join(ROOT, 'supabase/functions')
const OUT_DIR = join(ROOT, 'supabase/dashboard')

// Fungsi yang dipasang lewat Dashboard + apakah JWT verification harus DIMATIKAN
export const FUNCTIONS = [
  { name: 'lead-submit', verifyJwt: false },
  { name: 'notify-lead', verifyJwt: false },
  { name: 'media-r2', verifyJwt: true },
  { name: 'midtrans-create', verifyJwt: true },
  { name: 'midtrans-webhook', verifyJwt: false },
  { name: 'domain-verify', verifyJwt: true },
  { name: 'stock-search', verifyJwt: true },
  { name: 'ai-generate', verifyJwt: true },
]

const IMPORT_RE = /^import\s*\{([^}]*)\}\s*from\s*['"]\.\.\/_shared\/([\w-]+)\.ts['"];?\s*$/gm

/** Bungkus modul bersama dalam fungsi agar nama di dalamnya tidak bentrok dengan kode fungsi utama */
function wrapModule(mod) {
  const src = readFileSync(join(FN_DIR, '_shared', `${mod}.ts`), 'utf8')
  if (/^\s*import\s/m.test(src)) throw new Error(`_shared/${mod}.ts memakai import — belum didukung pembuat file dashboard`)
  const values = []
  const body = src.replace(/^export\s+(async\s+function|function|const|let|interface|type)\s+(\w+)/gm, (_, kind, name) => {
    if (kind !== 'interface' && kind !== 'type') values.push(name)
    return `${kind} ${name}`
  })
  if (/^export\s/m.test(body)) throw new Error(`_shared/${mod}.ts punya bentuk export yang belum didukung`)
  const id = `__shared_${mod.replace(/\W/g, '_')}`
  const indented = body.trimEnd().split('\n').map((l) => (l ? '  ' + l : l)).join('\n')
  return { id, code: `// ── Kode bersama: supabase/functions/_shared/${mod}.ts ──\nconst ${id} = (() => {\n${indented}\n  return { ${values.join(', ')} }\n})()` }
}

export function build(name, verifyJwt) {
  const src = readFileSync(join(FN_DIR, name, 'index.ts'), 'utf8')
  const mods = new Map()
  const imports = []
  const rest = src.replace(IMPORT_RE, (_, names, mod) => {
    if (!mods.has(mod)) mods.set(mod, wrapModule(mod))
    const list = names.split(',').map((s) => s.trim()).filter(Boolean)
    if (list.some((n) => /\s+as\s+|^type\s/.test(n))) throw new Error(`${name}: impor dengan "as"/"type" belum didukung`)
    imports.push(`const { ${list.join(', ')} } = ${mods.get(mod).id}`)
    return '\u0000'
  })
  // Impor biasa (npm:, jsr:) tetap di paling atas
  const lines = rest.split('\n')
  let cut = 0
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim()
    if (l === '' || l.startsWith('//') || l.startsWith('/*') || l.startsWith('*') || l.startsWith('import ') || l === '\u0000') cut = i + 1
    else break
  }
  const head = lines.slice(0, cut).filter((l) => l !== '\u0000').join('\n').trimEnd()
  const tail = lines.slice(cut).filter((l) => l !== '\u0000').join('\n').trimStart()
  const banner = [
    '// ============================================================================',
    `// Edge Function "${name}" — VERSI SATU FILE untuk Supabase Dashboard`,
    '// FILE OTOMATIS — jangan diedit. Ubah supabase/functions/' + name + '/index.ts,',
    '// lalu jalankan: npm run build:dashboard',
    '//',
    '// Cara pasang: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor',
    `//   • Nama fungsi: ${name}`,
    '//   • Hapus contoh kode, tempel SELURUH isi file ini, lalu klik Deploy function',
    verifyJwt
      ? '//   • JWT verification: biarkan MENYALA (bawaan)'
      : '//   • WAJIB: setelah deploy, buka Details → matikan "Enforce JWT Verification" → Save',
    '// ============================================================================',
  ].join('\n')
  return `${banner}\n${head}\n\n${[...mods.values()].map((m) => m.code).join('\n\n')}\n\n${imports.join('\n')}\n\n${tail}`.replace(/\n{3,}/g, '\n\n')
}

const isMain = process.argv[1] && basename(process.argv[1]) === basename(fileURLToPath(import.meta.url))
if (isMain) {
  const check = process.argv.includes('--check')
  let stale = 0
  mkdirSync(OUT_DIR, { recursive: true })
  for (const { name, verifyJwt } of FUNCTIONS) {
    const out = join(OUT_DIR, `${name}.ts`)
    const code = build(name, verifyJwt)
    if (check) {
      if (!existsSync(out) || readFileSync(out, 'utf8') !== code) { console.error(`✗ supabase/dashboard/${name}.ts tidak sama dengan sumbernya — jalankan: npm run build:dashboard`); stale++ }
      else console.log(`✓ ${name}`)
    } else { writeFileSync(out, code); console.log(`→ supabase/dashboard/${name}.ts`) }
  }
  if (stale) process.exit(1)
}
