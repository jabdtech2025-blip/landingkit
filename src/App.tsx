import { ReferralCatcher } from './components/Referral'
import { GuideProvider } from './components/GuideVideo'
import { AppTranslator } from './i18n/AppTranslator'
import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { PlansProvider } from './lib/plans'
import { api } from './lib/api'
import { HASH } from './lib/urls'
import { RESERVED_SLUGS, ROOT_DOMAIN } from './config'
import ErrorBoundary from './components/ErrorBoundary'
// Setiap rute dimuat terpisah: pengunjung halaman pelanggan tidak ikut mengunduh editor & dashboard
const Home = lazy(() => import('./pages/Home'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const DashboardLayout = lazy(() => import('./components/DashboardLayout'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Editor = lazy(() => import('./pages/editor/Editor'))
const Leads = lazy(() => import('./pages/Leads'))
const Wishes = lazy(() => import('./pages/Wishes'))
const Billing = lazy(() => import('./pages/Billing'))
const Admin = lazy(() => import('./pages/Admin'))
const Analytics = lazy(() => import('./pages/Analytics'))
const PublicPage = lazy(() => import('./pages/PublicPage'))
const EntryPage = lazy(() => import('./pages/PublicPage').then((m) => ({ default: m.EntryPage })))
const InvoiceDoc = lazy(() => import('./pages/InvoiceDoc'))
const HelpCenter = lazy(() => import('./pages/HelpCenter'))
const Gallery = lazy(() => import('./pages/Gallery'))
const Examples = lazy(() => import('./pages/Examples'))
const SitePage = lazy(() => import('./pages/PublicPage').then((m) => ({ default: m.SitePage })))
const Library = lazy(() => import('./pages/Library'))
const CollectionsList = lazy(() => import('./pages/Collections').then((m) => ({ default: m.CollectionsList })))
const CollectionDetail = lazy(() => import('./pages/Collections').then((m) => ({ default: m.CollectionDetail })))
const Legal = lazy(() => import('./pages/Legal'))
const PaymentSimulation = lazy(() => import('./pages/PaymentSimulation'))
const Account = lazy(() => import('./pages/Account'))

const Loading = () => <div className="flex min-h-screen items-center justify-center text-sm text-neutral-400">Memuat…</div>

/** Tentukan apakah host ini subdomain pelanggan / domain kustom */
function useHostPage() {
  const host = location.hostname.toLowerCase()
  const sub = host.endsWith(`.${ROOT_DOMAIN}`) ? host.slice(0, -ROOT_DOMAIN.length - 1) : null
  const isSubdomain = !!sub && !sub.includes('.') && !RESERVED_SLUGS.includes(sub)
  const maybeCustom = !sub && host !== ROOT_DOMAIN && host !== 'localhost' && !/^[\d.]+$/.test(host)
    && !host.endsWith('.vercel.app') && !host.endsWith('.netlify.app') && !api.demo
  const [state, setState] = useState<{ checking: boolean; domain: string | null }>({ checking: maybeCustom, domain: null })
  useEffect(() => {
    if (!maybeCustom) return
    const bare = host.replace(/^www\./, '')
    api.getPublicPage({ domain: bare })
      .then((p) => (p ? bare : api.getPublicPage({ domain: host }).then((q) => (q ? host : null))))
      .then((domain) => setState({ checking: false, domain }))
      .catch(() => setState({ checking: false, domain: null }))
  }, [host, maybeCustom])
  return { subSlug: isSubdomain ? sub : null, ...state }
}

export default function App() {
  const { subSlug, checking, domain } = useHostPage()
  if (checking) return null
  const Router = HASH ? HashRouter : BrowserRouter

  // situs pelanggan di subdomain / domain sendiri
  if (subSlug || domain) {
    const id = subSlug ? { slug: subSlug } : { domain: domain! }
    return (
      <ErrorBoundary>
        <Suspense fallback={<Loading />}>
          <Router>
            <Routes>
              <Route path="/" element={<PublicPage {...id} />} />
              <Route path="/:sub" element={<SitePage {...id} />} />
              <Route path="/:col/:entry" element={<EntryPage {...id} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </Suspense>
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary>
    <PlansProvider>
    <AuthProvider>
    <GuideProvider>
    <Suspense fallback={<Loading />}>
      <Router>
        <AppTranslator />
        <ReferralCatcher />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/masuk" element={<AuthPage mode="login" />} />
          <Route path="/daftar" element={<AuthPage mode="register" />} />
          <Route path="/lupa-sandi" element={<AuthPage mode="forgot" />} />
          <Route path="/atur-sandi" element={<AuthPage mode="reset" />} />
          <Route path="/simulasi-bayar/:number" element={<PaymentSimulation />} />
          <Route path="/syarat" element={<Legal kind="terms" />} />
          <Route path="/privasi" element={<Legal kind="privacy" />} />
          <Route path="/p/:slug" element={<PublicPage />} />
          <Route path="/p/:slug/:sub" element={<SitePage />} />
          <Route path="/p/:slug/:col/:entry" element={<EntryPage />} />
          <Route path="/editor/:id" element={<Editor />} />
          <Route path="/tagihan/:number" element={<InvoiceDoc />} />
          <Route path="/galeri" element={<Gallery />} />
          <Route path="/contoh" element={<Examples />} />
          <Route path="/bantuan" element={<HelpCenter />} />
          <Route path="/bantuan/:article" element={<HelpCenter />} />
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/dashboard/analitik" element={<Analytics />} />
            <Route path="/dashboard/leads" element={<Leads />} />
            <Route path="/dashboard/ucapan" element={<Wishes />} />
            <Route path="/dashboard/koleksi" element={<CollectionsList />} />
            <Route path="/dashboard/koleksi/:id" element={<CollectionDetail />} />
            <Route path="/dashboard/pustaka" element={<Library />} />
            <Route path="/dashboard/paket" element={<Billing />} />
            <Route path="/dashboard/akun" element={<Account />} />
            <Route path="/admin" element={<Admin />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </Suspense>
    </GuideProvider>
    </AuthProvider>
    </PlansProvider>
    </ErrorBoundary>
  )
}
