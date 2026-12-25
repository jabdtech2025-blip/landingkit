import type { Theme } from '../types'

/** Font Google yang tersedia (dimuat otomatis saat dipakai) */
export const FONTS: { name: string; kind: 'sans' | 'serif' | 'display'; weights: string }[] = [
  { name: 'Plus Jakarta Sans', kind: 'sans', weights: '400;500;600;700;800' },
  { name: 'Inter', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Poppins', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Manrope', kind: 'sans', weights: '400;500;600;700;800' },
  { name: 'DM Sans', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Outfit', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Montserrat', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Nunito', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Work Sans', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Lexend', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Space Grotesk', kind: 'display', weights: '400;500;600;700' },
  { name: 'Sora', kind: 'display', weights: '400;500;600;700;800' },
  { name: 'Bricolage Grotesque', kind: 'display', weights: '400;500;600;700;800' },
  { name: 'Playfair Display', kind: 'serif', weights: '400;500;600;700;800;900' },
  { name: 'Lora', kind: 'serif', weights: '400;500;600;700' },
  { name: 'Merriweather', kind: 'serif', weights: '400;700;900' },
  { name: 'Fraunces', kind: 'serif', weights: '400;500;600;700;800;900' },
  { name: 'DM Serif Display', kind: 'serif', weights: '400' },
  { name: 'Rubik', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Figtree', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Urbanist', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Quicksand', kind: 'sans', weights: '400;500;600;700' },
  { name: 'Raleway', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Lato', kind: 'sans', weights: '400;700;900' },
  { name: 'Cormorant Garamond', kind: 'serif', weights: '400;500;600;700' },
  { name: 'Libre Baskerville', kind: 'serif', weights: '400;700' },
  { name: 'Cinzel', kind: 'serif', weights: '400;500;600;700;800;900' },
  { name: 'Great Vibes', kind: 'display', weights: '400' },
  { name: 'Dancing Script', kind: 'display', weights: '400;500;600;700' },
  // huruf Arab (kaligrafi naskh & modern) — untuk lembaga Islam, kursus bahasa Arab, undangan
  { name: 'Amiri', kind: 'serif', weights: '400;700' },
  { name: 'Noto Naskh Arabic', kind: 'serif', weights: '400;500;600;700' },
  { name: 'Cairo', kind: 'sans', weights: '400;500;600;700;800;900' },
  { name: 'Tajawal', kind: 'sans', weights: '400;500;700;800;900' },
]

/** Tumpukan font dengan cadangan yang sesuai jenisnya */
export function fontStack(name: string | undefined) {
  const f = FONTS.find((x) => x.name === name)
  const fallback = f?.kind === 'serif' ? 'Georgia, "Times New Roman", serif' : 'system-ui, -apple-system, "Segoe UI", sans-serif'
  return name ? `"${name}", ${fallback}` : fallback
}

const loaded = new Set<string>()
/** Sisipkan stylesheet Google Fonts sekali per font */
export function ensureFonts(names: (string | undefined)[]) {
  if (typeof document === 'undefined') return
  names.forEach((n) => {
    if (!n || loaded.has(n)) return
    const f = FONTS.find((x) => x.name === n)
    if (!f) return
    loaded.add(n)
    const id = `lk-font-${n.replace(/\s+/g, '-')}`
    if (document.getElementById(id)) return
    const l = document.createElement('link')
    l.id = id; l.rel = 'stylesheet'
    l.href = `https://fonts.googleapis.com/css2?family=${n.replace(/ /g, '+')}:wght@${f.weights}&display=swap`
    document.head.appendChild(l)
  })
}

// ---------- warna ----------
export function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.trim().replace('#', '').match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (!m) return null
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1]
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
export function luminance(hex: string) {
  const rgb = hexToRgb(hex); if (!rgb) return 0
  const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
/** Warna teks yang terbaca di atas warna tertentu */
export const readableOn = (hex: string) => (contrast(hex, '#ffffff') >= contrast(hex, '#0a0a0a') ? '#ffffff' : '#0a0a0a')

export function basePalette(dark: boolean) {
  return dark
    ? { bg: '#0b0f19', text: '#f1f5f9', muted: '#94a3b8', surface: '#111827', border: '#1f2937' }
    : { bg: '#ffffff', text: '#0f172a', muted: '#64748b', surface: '#f8fafc', border: '#e2e8f0' }
}

/** Palet akhir tema (default + warna kustom) */
export function resolvePalette(t: Theme) {
  const base = basePalette(t.mode === 'dark')
  const c = t.colors ?? {}
  return {
    bg: c.bg || base.bg, text: c.text || base.text, muted: c.muted || base.muted,
    surface: c.surface || base.surface, border: c.border || base.border,
    accent: c.accent || '',
  }
}

// ---------- preset ----------
export const THEME_PRESETS: { name: string; desc: string; theme: Theme }[] = [
  { name: 'Hitam Minimal', desc: 'Monokrom tegas, premium', theme: {
    primary: '#0a0a0a', font: 'Inter', headingFont: 'Inter', radius: 'md', mode: 'light', scale: 'lg', headingWeight: '800', headingTracking: 'tight',
    button: { shape: 'pill', style: 'solid', size: 'md' }, card: 'bordered', container: 'normal', spacing: 'airy', anim: 'up', pattern: 'none',
    colors: { bg: '#ffffff', surface: '#fafafa', text: '#0a0a0a', muted: '#737373', border: '#e5e5e5', accent: '#525252' } } },
  { name: 'Malam Neon', desc: 'Gelap dengan aksen menyala', theme: {
    primary: '#a3e635', font: 'Space Grotesk', headingFont: 'Space Grotesk', radius: 'lg', mode: 'dark', scale: 'lg', headingWeight: '700', headingTracking: 'tight',
    button: { shape: 'rounded', style: 'gradient', size: 'md', shadow: true }, card: 'glass', container: 'normal', spacing: 'normal', anim: 'up', pattern: 'grid',
    colors: { bg: '#050505', surface: '#111111', text: '#fafafa', muted: '#a3a3a3', border: '#262626', accent: '#22d3ee' } } },
  { name: 'Indigo Modern', desc: 'SaaS & teknologi', theme: {
    primary: '#4f46e5', font: 'Plus Jakarta Sans', headingFont: 'Plus Jakarta Sans', radius: 'xl', mode: 'light', scale: 'md', headingWeight: '800', headingTracking: 'tight',
    button: { shape: 'rounded', style: 'gradient', size: 'md', shadow: true }, card: 'shadow', container: 'normal', spacing: 'normal', anim: 'up', pattern: 'glow',
    colors: { accent: '#9333ea' } } },
  { name: 'Elegan Serif', desc: 'Butik, kuliner, hotel', theme: {
    primary: '#7c2d12', font: 'Lora', headingFont: 'Playfair Display', radius: 'none', mode: 'light', scale: 'lg', headingWeight: '600', headingTracking: 'normal',
    button: { shape: 'square', style: 'outline', size: 'md', uppercase: true }, card: 'flat', container: 'narrow', spacing: 'airy', anim: 'fade', pattern: 'none',
    colors: { bg: '#fdfaf6', surface: '#f5efe6', text: '#292524', muted: '#78716c', border: '#e7e0d6', accent: '#b45309' } } },
  { name: 'Hijau Segar', desc: 'Kesehatan, organik, edukasi', theme: {
    primary: '#059669', font: 'Nunito', headingFont: 'Nunito', radius: 'xl', mode: 'light', scale: 'md', headingWeight: '800', headingTracking: 'normal',
    button: { shape: 'pill', style: 'solid', size: 'md', shadow: true }, card: 'shadow', container: 'normal', spacing: 'normal', anim: 'up', pattern: 'dots',
    colors: { surface: '#f0fdf4', accent: '#84cc16' } } },
  { name: 'Hangat Ceria', desc: 'UMKM makanan & anak', theme: {
    primary: '#ea580c', font: 'Poppins', headingFont: 'Bricolage Grotesque', radius: 'xl', mode: 'light', scale: 'lg', headingWeight: '800', headingTracking: 'tight',
    button: { shape: 'pill', style: 'solid', size: 'lg' }, card: 'flat', container: 'normal', spacing: 'normal', anim: 'zoom', pattern: 'none',
    colors: { bg: '#fffbf5', surface: '#ffedd5', text: '#1c1917', muted: '#78716c', border: '#fed7aa', accent: '#facc15' } } },
  { name: 'Korporat Biru', desc: 'Konsultan, B2B, finansial', theme: {
    primary: '#1d4ed8', font: 'Work Sans', headingFont: 'Manrope', radius: 'sm', mode: 'light', scale: 'md', headingWeight: '700', headingTracking: 'normal',
    button: { shape: 'rounded', style: 'solid', size: 'md' }, card: 'bordered', container: 'wide', spacing: 'normal', anim: 'fade', pattern: 'none',
    colors: { surface: '#f8fafc', accent: '#0ea5e9' } } },
  { name: 'Pastel Lembut', desc: 'Kecantikan, wedding, kreator', theme: {
    primary: '#db2777', font: 'DM Sans', headingFont: 'Fraunces', radius: 'xl', mode: 'light', scale: 'lg', headingWeight: '600', headingTracking: 'normal',
    button: { shape: 'pill', style: 'soft', size: 'md' }, card: 'glass', container: 'narrow', spacing: 'airy', anim: 'up', pattern: 'glow',
    colors: { bg: '#fff7fb', surface: '#ffffff', text: '#3b0a24', muted: '#9d6b85', border: '#fbcfe8', accent: '#a78bfa' } } },
]
