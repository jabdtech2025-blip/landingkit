import { useEffect, useState } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { PlansProvider } from './lib/plans'
import { api } from './lib/api'
import { HASH } from './lib/urls'
import { RESERVED_SLUGS, ROOT_DOMAIN } from './config'
import Home from './pages/Home'
import AuthPage from './pages/AuthPage'
import DashboardLayout from './components/DashboardLayout'
import Dashboard from './pages/Dashboard'
import Editor from './pages/editor/Editor'
import Leads from './pages/Leads'
import Wishes from './pages/Wishes'
import Billing from './pages/Billing'
import Admin from './pages/Admin'
import Analytics from './pages/Analytics'
import PublicPage, { EntryPage } from './pages/PublicPage'
import Library from './pages/Library'
import { CollectionDetail, CollectionsList } from './pages/Collections'
import Legal from './pages/Legal'
import PaymentSimulation from './pages/PaymentSimulation'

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
      <Router>
        <Routes>
          <Route path="/" element={<PublicPage {...id} />} />
          <Route path="/:col/:entry" element={<EntryPage {...id} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    )
  }

  return (
    <PlansProvider>
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/masuk" element={<AuthPage mode="login" />} />
          <Route path="/daftar" element={<AuthPage mode="register" />} />
          <Route path="/simulasi-bayar/:number" element={<PaymentSimulation />} />
          <Route path="/syarat" element={<Legal kind="terms" />} />
          <Route path="/privasi" element={<Legal kind="privacy" />} />
          <Route path="/p/:slug" element={<PublicPage />} />
          <Route path="/p/:slug/:col/:entry" element={<EntryPage />} />
          <Route path="/editor/:id" element={<Editor />} />
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/dashboard/analitik" element={<Analytics />} />
            <Route path="/dashboard/leads" element={<Leads />} />
            <Route path="/dashboard/ucapan" element={<Wishes />} />
            <Route path="/dashboard/koleksi" element={<CollectionsList />} />
            <Route path="/dashboard/koleksi/:id" element={<CollectionDetail />} />
            <Route path="/dashboard/pustaka" element={<Library />} />
            <Route path="/dashboard/paket" element={<Billing />} />
            <Route path="/admin" element={<Admin />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
    </PlansProvider>
  )
}
