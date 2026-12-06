import React, { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  Eye,
  Lock,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react'
import BrandMark from './BrandMark'

function formatVital(metric, val) {
  if (val === null || val === undefined) return '—'
  if (metric === 'CLS') return Number(val).toFixed(3)
  return `${Math.round(val)} ms`
}

function VitalStatusBadge({ metric, data }) {
  if (!data || data.value === null || data.value === undefined) {
    return <span className="text-ink-500 text-xs tabular-nums">No samples</span>
  }
  const label = formatVital(metric, data.value)
  if (data.status === 'good') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 tabular-nums">
        <CheckCircle2 size={13} aria-hidden="true" />
        <span>{label} · Good</span>
      </span>
    )
  }
  if (data.status === 'needs-improvement') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold-600 tabular-nums">
        <AlertTriangle size={13} aria-hidden="true" />
        <span>{label} · Needs Work</span>
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 tabular-nums">
      <XCircle size={13} aria-hidden="true" />
      <span>{label} · Poor</span>
    </span>
  )
}

export default function AdminDashboard({ onGoHome }) {
  const [authStatus, setAuthStatus] = useState({ loading: true, configured: true, mode: 'login' })
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authSubmitting, setAuthSubmitting] = useState(false)

  const [days, setDays] = useState(7)
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState('')

  const [overview, setOverview] = useState(null)
  const [seoAudit, setSeoAudit] = useState(null)
  const [vitals, setVitals] = useState(null)
  const [redirectsData, setRedirectsData] = useState({ redirects: [], notFoundLogs: [] })

  const [targetInputs, setTargetInputs] = useState({})
  const [newSource, setNewSource] = useState('')
  const [newTarget, setNewTarget] = useState('/lands/')
  const [redirectMsg, setRedirectMsg] = useState('')

  const [sitemapPingState, setSitemapPingState] = useState({ running: false, result: null, error: '' })

  useEffect(() => {
    let active = true
    fetch('/api/admin/auth-status')
      .then(async (r) => {
        const text = await r.text()
        let data
        try {
          data = text ? JSON.parse(text) : {}
        } catch {
          throw new Error(
            r.status === 404 || r.status === 200
              ? 'Admin API returned HTML instead of JSON. Ensure the server or Cloudflare API functions are deployed.'
              : `HTTP ${r.status}: ${r.statusText || 'Non-JSON server response'}`
          )
        }
        if (!r.ok) {
          throw new Error(data.error || `HTTP ${r.status}`)
        }
        return data
      })
      .then((data) => {
        if (active) setAuthStatus({ loading: false, ...data, apiError: null })
      })
      .catch((err) => {
        console.warn('[admin auth-status check]', err.message)
        if (active) {
          setAuthStatus({
            loading: false,
            configured: true,
            mode: 'login',
            apiError: err.message,
          })
        }
      })
    return () => {
      active = false
    }
  }, [])

  const authFetch = useCallback(
    async (url, options = {}) => {
      const resp = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      })
      if (resp.status === 401) {
        setToken('')
        throw new Error('Session expired. Please sign in again.')
      }
      return resp
    },
    [token]
  )

  const loadDashboardData = useCallback(async () => {
    if (!token) return
    setLoadingData(true)
    setDataError('')
    try {
      const [ovResp, seoResp, vitResp, redResp] = await Promise.all([
        authFetch(`/api/admin/overview?days=${days}`),
        authFetch('/api/admin/seo-audit'),
        authFetch(`/api/admin/vitals?days=${days}`),
        authFetch('/api/admin/redirects'),
      ])

      const parseJsonSafe = async (resp, name) => {
        const text = await resp.text()
        try {
          return text ? JSON.parse(text) : {}
        } catch {
          throw new Error(`${name} returned invalid response (HTTP ${resp.status})`)
        }
      }

      const [ov, seo, vit, red] = await Promise.all([
        parseJsonSafe(ovResp, 'Overview'),
        parseJsonSafe(seoResp, 'SEO Audit'),
        parseJsonSafe(vitResp, 'Vitals'),
        parseJsonSafe(redResp, 'Redirects'),
      ])

      setOverview(ov)
      setSeoAudit(seo)
      setVitals(vit)
      setRedirectsData(red)
    } catch (err) {
      console.error('[loadDashboardData error]', err)
      setDataError(err.message || 'Failed to load admin trackers.')
    } finally {
      setLoadingData(false)
    }
  }, [token, days, authFetch])

  useEffect(() => {
    if (token) {
      loadDashboardData()
    }
  }, [token, loadDashboardData])

  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    setAuthError('')

    if (authStatus.mode === 'setup') {
      if (password.trim().length < 8) {
        setAuthError('Password must be at least 8 characters.')
        return
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.')
        return
      }
    }

    setAuthSubmitting(true)
    try {
      const endpoint = authStatus.mode === 'setup' ? '/api/admin/setup' : '/api/admin/login'
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const text = await resp.text()
      let data = {}
      try {
        data = text ? JSON.parse(text) : {}
      } catch {
        console.error('[admin auth non-json response]', {
          status: resp.status,
          statusText: resp.statusText,
          text: text.slice(0, 300),
        })
        setAuthError(
          `Server returned HTTP ${resp.status} (${resp.statusText || 'Endpoint unavailable'}). Verify that server or API functions are running.`
        )
        return
      }

      if (!resp.ok) {
        console.warn('[admin auth rejected]', { status: resp.status, error: data.error })
        setAuthError(data.error || `Authentication failed (HTTP ${resp.status}).`)
        return
      }

      setToken(data.token)
      setPassword('')
      setConfirmPassword('')
      setAuthStatus((prev) => ({ ...prev, loading: false, configured: true, mode: 'login', apiError: null }))
    } catch (err) {
      console.error('[admin auth exception]', err)
      setAuthError(err.message ? `Connection error: ${err.message}` : 'Unable to verify credentials right now.')
    } finally {
      setAuthSubmitting(false)
    }
  }

  const handleCreateRedirect = async (sourcePath, targetPath) => {
    setRedirectMsg('')
    try {
      const resp = await authFetch('/api/admin/redirects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source_path: sourcePath, target_path: targetPath }),
      })
      const text = await resp.text()
      let data = {}
      try {
        data = text ? JSON.parse(text) : {}
      } catch {
        data = { error: `Server returned HTTP ${resp.status}` }
      }
      if (!resp.ok) {
        setRedirectMsg(data.error || 'Could not save redirect.')
        return
      }
      setNewSource('')
      setRedirectMsg(`Saved 301 redirect: ${sourcePath} -> ${targetPath}`)
      loadDashboardData()
    } catch (err) {
      setRedirectMsg(err.message || 'Could not save redirect.')
    }
  }

  const handleDeleteRedirect = async (id) => {
    setRedirectMsg('')
    try {
      const resp = await authFetch(`/api/admin/redirects?id=${id}`, { method: 'DELETE' })
      if (resp.ok) {
        loadDashboardData()
      }
    } catch (err) {
      setRedirectMsg(err.message)
    }
  }

  const handleSitemapPing = async () => {
    setSitemapPingState({ running: true, result: null, error: '' })
    try {
      const resp = await authFetch('/api/admin/sitemap-ping', { method: 'POST' })
      const data = await resp.json()
      if (!resp.ok) {
        setSitemapPingState({ running: false, result: null, error: data.error || 'Ping failed' })
        return
      }
      setSitemapPingState({ running: false, result: data, error: '' })
    } catch (err) {
      setSitemapPingState({ running: false, result: null, error: err.message })
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-sand-50 flex flex-col justify-between">
        <header className="bg-white border-b border-sand-200 px-5 sm:px-8 h-16 flex items-center justify-between">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault()
              onGoHome?.()
            }}
            aria-label="Back to GlobalLandlord Home"
            className="inline-flex items-center gap-2 text-xs font-semibold text-ink hover:text-brand-500 transition"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Site</span>
          </a>
          <BrandMark light={false} compact />
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white border border-sand-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-sand-100 text-ink flex items-center justify-center">
                <Lock size={18} aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-xl font-semibold text-ink">
                  {authStatus.mode === 'setup' ? 'Claim Admin Access' : 'Admin Sign In'}
                </h1>
                <p className="text-xs text-ink-500">
                  {authStatus.mode === 'setup'
                    ? 'Set your initial password (no ADMIN_PASSWORD env set yet).'
                    : 'Enter your admin password to open Core Trackers & SEO Audit.'}
                </p>
              </div>
            </div>

            {authStatus.loading ? (
              <p className="text-sm text-ink-500 py-6 text-center">Checking server configuration…</p>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authStatus.apiError && (
                  <div role="alert" className="text-xs font-medium text-amber-850 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
                    <p className="font-semibold text-amber-900 mb-0.5">Hosting &amp; Backend Notice:</p>
                    <p className="text-amber-800">{authStatus.apiError}</p>
                    <p className="mt-1 text-[11px] text-amber-700">
                      If deploying to Cloudflare or Node, verify that ADMIN_PASSWORD is configured in your hosting environment variables.
                    </p>
                  </div>
                )}

                <div>
                  <label htmlFor="admin-password" className="block text-xs font-semibold text-ink mb-1.5">
                    {authStatus.mode === 'setup' ? 'Create Admin Password (min 8 chars)' : 'Admin Password'}
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={authStatus.mode === 'setup' ? 8 : 1}
                    autoComplete={authStatus.mode === 'setup' ? 'new-password' : 'current-password'}
                    className="w-full rounded-xl border border-sand-300 bg-sand-50 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                  />
                </div>

                {authStatus.mode === 'setup' && (
                  <div>
                    <label htmlFor="admin-password-confirm" className="block text-xs font-semibold text-ink mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      id="admin-password-confirm"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-sand-300 bg-sand-50 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                    />
                  </div>
                )}

                {authError && (
                  <p role="alert" className="text-xs font-medium text-brand-600 bg-brand-50 border border-brand-200 rounded-lg px-3 py-2">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-2.5 px-5 rounded-full bg-ink hover:bg-ink-700 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  {authSubmitting
                    ? 'Verifying…'
                    : authStatus.mode === 'setup'
                      ? 'Set Admin Password & Continue'
                      : 'Sign In to Admin'}
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    )
  }

  const totals = overview?.totals || {
    totalViews: 0,
    uniqueSessions: 0,
    totalInspections: 0,
    totalLeadActions: 0,
    aiReferrals: 0,
  }

  return (
    <div className="min-h-screen bg-sand-50 text-ink font-body">
      {/* Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-sand-200">
        <div className="container-app h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                onGoHome?.()
              }}
              aria-label="Return to Public Homepage"
              className="whitespace-nowrap shrink-0"
            >
              <BrandMark light={false} compact />
            </a>
            <span className="hidden sm:inline text-sand-300">/</span>
            <h1 className="text-sm sm:text-base font-semibold text-ink truncate">
              SEO &amp; Lead Core Trackers
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-sand-100 p-1 rounded-lg border border-sand-200" role="group" aria-label="Time window">
              {[7, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer tabular-nums ${
                    days === d ? 'bg-white text-ink shadow-xs' : 'text-ink-600 hover:text-ink'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSitemapPing}
              disabled={sitemapPingState.running}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Compass size={13} aria-hidden="true" />
              <span>{sitemapPingState.running ? 'Pinging…' : 'Ping Sitemap'}</span>
            </button>

            <button
              type="button"
              onClick={loadDashboardData}
              disabled={loadingData}
              aria-label="Refresh telemetry"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sand-300 bg-white hover:bg-sand-100 text-xs font-semibold text-ink transition cursor-pointer whitespace-nowrap"
            >
              <RefreshCw size={13} className={loadingData ? 'animate-spin' : ''} aria-hidden="true" />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setToken('')}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sand-300 bg-white hover:bg-sand-100 text-xs font-semibold text-ink-600 hover:text-ink transition cursor-pointer whitespace-nowrap"
            >
              <LogOut size={13} aria-hidden="true" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container-app py-6 sm:py-8 space-y-6">
        {dataError && (
          <div role="alert" className="bg-brand-50 border border-brand-200 text-brand-700 rounded-xl px-4 py-3 text-xs sm:text-sm">
            {dataError}
          </div>
        )}

        {/* Mobile Sitemap Action + Ping Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:hidden">
          <button
            type="button"
            onClick={handleSitemapPing}
            disabled={sitemapPingState.running}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-500 text-white text-xs font-semibold"
          >
            <Compass size={14} aria-hidden="true" />
            <span>{sitemapPingState.running ? 'Updating Sitemap…' : 'Regenerate & Ping Sitemap'}</span>
          </button>
        </div>

        {sitemapPingState.result && (
          <div className="bg-forest-50 border border-forest-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-forest-800 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Sitemap Regenerated:</strong> {sitemapPingState.result.urlCount} live canonical URLs written · IndexNow: {sitemapPingState.result.indexNowStatus}
            </span>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline inline-flex items-center gap-1"
            >
              <span>View sitemap.xml</span>
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          </div>
        )}

        {/* KPI Overview Strip */}
        <section aria-label="Traffic and Lead Summary" className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-white border border-sand-200 rounded-xl p-4">
            <p className="text-xs text-ink-500 font-medium">Pageviews ({days}d)</p>
            <p className="text-2xl font-display font-bold text-ink mt-1 tabular-nums">{totals.totalViews}</p>
          </div>
          <div className="bg-white border border-sand-200 rounded-xl p-4">
            <p className="text-xs text-ink-500 font-medium">Unique Sessions</p>
            <p className="text-2xl font-display font-bold text-ink mt-1 tabular-nums">{totals.uniqueSessions}</p>
          </div>
          <div className="bg-white border border-sand-200 rounded-xl p-4">
            <p className="text-xs text-ink-500 font-medium">Lands Inspected</p>
            <p className="text-2xl font-display font-bold text-brand-600 mt-1 tabular-nums">{totals.totalInspections}</p>
          </div>
          <div className="bg-white border border-sand-200 rounded-xl p-4">
            <p className="text-xs text-ink-500 font-medium">Lead Actions</p>
            <p className="text-2xl font-display font-bold text-forest-700 mt-1 tabular-nums">{totals.totalLeadActions}</p>
          </div>
          <div className="bg-white border border-sand-200 rounded-xl p-4 col-span-2 md:col-span-1">
            <p className="text-xs text-ink-500 font-medium">AI Search Referrals</p>
            <p className="text-2xl font-display font-bold text-gold-600 mt-1 tabular-nums">{totals.aiReferrals}</p>
          </div>
        </section>

        {/* Lead Intent: Which Lands Leads Inspect & Actions */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-sand-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sand-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-brand-500" aria-hidden="true" />
                <h2 className="font-semibold text-sm text-ink">Lead Interest by Estate ({days}d)</h2>
              </div>
              <span className="text-xs text-ink-500">Inspections &amp; Inquiries</span>
            </div>

            {overview?.inspectedLands?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-sand-50 text-ink-600 border-b border-sand-200">
                    <tr>
                      <th scope="col" className="py-2.5 px-4 font-semibold">Land / Estate</th>
                      <th scope="col" className="py-2.5 px-4 font-semibold text-right">Inspected</th>
                      <th scope="col" className="py-2.5 px-4 font-semibold text-right">WhatsApp / Call</th>
                      <th scope="col" className="py-2.5 px-4 font-semibold text-right">Save / Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-200">
                    {overview.inspectedLands.map((row) => (
                      <tr key={row.slug} className="hover:bg-sand-50">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-ink">{row.title}</div>
                          <div className="text-xs text-ink-500 tabular-nums">{row.price}</div>
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold tabular-nums">{row.inspections}</td>
                        <td className="py-2.5 px-4 text-right font-semibold text-forest-700 tabular-nums">{row.inquiries}</td>
                        <td className="py-2.5 px-4 text-right text-ink-600 tabular-nums">{row.savesShares}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-6 text-xs sm:text-sm text-ink-500">
                No estate inspections recorded yet in the last {days} days. When a visitor inspects a plot or clicks WhatsApp/Call, interest per estate appears here.
              </p>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-sand-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sand-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity size={16} className="text-forest-700" aria-hidden="true" />
                <h2 className="font-semibold text-sm text-ink">Recent Lead Actions</h2>
              </div>
              <span className="text-xs text-ink-500">Anonymized</span>
            </div>

            {overview?.recentLeadActions?.length > 0 ? (
              <div className="divide-y divide-sand-200 max-h-80 overflow-y-auto">
                {overview.recentLeadActions.map((ev) => (
                  <div key={ev.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink truncate">
                        {ev.action_label || ev.event_type}
                      </p>
                      <p className="text-ink-500 truncate">
                        {ev.property_slug ? `/lands/${ev.property_slug}/` : ev.route} · {ev.referrer_channel} · {ev.device_type}
                      </p>
                    </div>
                    <span className="text-ink-500 tabular-nums shrink-0">
                      {new Date(ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="p-6 text-xs sm:text-sm text-ink-500">
                No recent lead actions captured yet.
              </p>
            )}
          </div>
        </section>

        {/* Top Pages & Referrers + AI Engine Breakdown */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-sand-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sand-200 flex items-center gap-2">
              <Eye size={16} className="text-ink-600" aria-hidden="true" />
              <h2 className="font-semibold text-sm text-ink">Top Pages ({days}d)</h2>
            </div>
            {overview?.topPages?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-sand-50 text-ink-600 border-b border-sand-200">
                    <tr>
                      <th scope="col" className="py-2.5 px-4 font-semibold">Route</th>
                      <th scope="col" className="py-2.5 px-4 font-semibold text-right">Views</th>
                      <th scope="col" className="py-2.5 px-4 font-semibold text-right">Sessions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-200">
                    {overview.topPages.map((p) => (
                      <tr key={p.route} className="hover:bg-sand-50">
                        <td className="py-2.5 px-4 font-mono text-xs text-ink">{p.route}</td>
                        <td className="py-2.5 px-4 text-right font-semibold tabular-nums">{p.views}</td>
                        <td className="py-2.5 px-4 text-right text-ink-600 tabular-nums">{p.sessions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-6 text-xs sm:text-sm text-ink-500">No pageviews recorded yet.</p>
            )}
          </div>

          <div className="bg-white border border-sand-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sand-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Search size={16} className="text-ink-600" aria-hidden="true" />
                <h2 className="font-semibold text-sm text-ink">Traffic Channels, Referrers &amp; Devices</h2>
              </div>
              {overview?.devices?.length > 0 && (
                <div className="text-xs text-ink-500 tabular-nums">
                  {overview.devices.map((d) => `${d.device}: ${d.count}`).join(' · ')}
                </div>
              )}
            </div>
            {overview?.referrers?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-sand-50 text-ink-600 border-b border-sand-200">
                    <tr>
                      <th scope="col" className="py-2.5 px-4 font-semibold">Channel</th>
                      <th scope="col" className="py-2.5 px-4 font-semibold">Referrer</th>
                      <th scope="col" className="py-2.5 px-4 font-semibold text-right">Visits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-200">
                    {overview.referrers.map((r, i) => (
                      <tr key={`${r.channel}-${r.domain}-${i}`} className="hover:bg-sand-50">
                        <td className="py-2.5 px-4 font-semibold text-ink">{r.channel}</td>
                        <td className="py-2.5 px-4 font-mono text-xs text-ink-600">{r.domain}</td>
                        <td className="py-2.5 px-4 text-right font-semibold tabular-nums">{r.visits}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-6 text-xs sm:text-sm text-ink-500">No referrer telemetry yet.</p>
            )}
          </div>
        </section>

        {/* Live SEO Health & Audit Table */}
        <section className="bg-white border border-sand-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-sand-200 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-sm text-ink">Live SEO Health &amp; Audit Table</h2>
            <span className="text-xs text-ink-500">
              {seoAudit?.auditedAt
                ? `Audited ${new Date(seoAudit.auditedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : 'Checking routes…'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-sand-50 text-ink-600 border-b border-sand-200">
                <tr>
                  <th scope="col" className="py-2.5 px-4 font-semibold">Public Route</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">HTTP</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">Title Len</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">Desc Len</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">Canonical</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">JSON-LD</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">Index</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold text-right">Missing Alt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-200">
                {(seoAudit?.routes || []).map((row) => {
                  const titleOk = row.titleLength >= 50 && row.titleLength <= 60
                  const descOk = row.descriptionLength >= 120 && row.descriptionLength <= 155
                  return (
                    <tr key={row.route} className="hover:bg-sand-50">
                      <td className="py-2.5 px-4 font-mono text-xs text-ink whitespace-nowrap">{row.route}</td>
                      <td className="py-2.5 px-4 tabular-nums">
                        <span className={row.status === 200 ? 'text-forest-700 font-semibold' : 'text-brand-600 font-semibold'}>
                          {row.status}
                        </span>
                      </td>
                      <td className={`py-2.5 px-4 tabular-nums ${titleOk ? 'text-forest-700 font-semibold' : 'text-gold-600'}`}>
                        {row.titleLength}
                      </td>
                      <td className={`py-2.5 px-4 tabular-nums ${descOk ? 'text-forest-700 font-semibold' : 'text-gold-600'}`}>
                        {row.descriptionLength}
                      </td>
                      <td className="py-2.5 px-4">
                        {row.canonicalOk ? (
                          <span className="text-forest-700 font-semibold">Exact</span>
                        ) : (
                          <span className="text-brand-600 font-semibold">Mismatch</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums">
                        {row.jsonLdCount > 0 ? `${row.jsonLdCount} schema` : 'Missing'}
                      </td>
                      <td className="py-2.5 px-4">
                        {row.noindex ? (
                          <span className="text-brand-600 font-semibold">noindex</span>
                        ) : (
                          <span className="text-forest-700">index</span>
                        )}
                      </td>
                      <td className={`py-2.5 px-4 text-right tabular-nums ${row.missingAltCount === 0 ? 'text-forest-700' : 'text-brand-600 font-semibold'}`}>
                        {row.missingAltCount}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Core Web Vitals Monitor (P75) */}
        <section className="bg-white border border-sand-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-sand-200 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-sm text-ink">Core Web Vitals Monitor (P75 · {days}d)</h2>
            <span className="text-xs text-ink-500">Targets: LCP &le; 2500ms · INP &le; 200ms · CLS &le; 0.10</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-sand-50 text-ink-600 border-b border-sand-200">
                <tr>
                  <th scope="col" className="py-2.5 px-4 font-semibold">Route</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold text-right">Samples</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">P75 LCP</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">P75 INP</th>
                  <th scope="col" className="py-2.5 px-4 font-semibold">P75 CLS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-200">
                {(vitals?.routes || []).map((row) => (
                  <tr key={row.route} className="hover:bg-sand-50">
                    <td className="py-2.5 px-4 font-mono text-xs text-ink whitespace-nowrap">{row.route}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-ink-600">{row.samples}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap"><VitalStatusBadge metric="LCP" data={row.lcp} /></td>
                    <td className="py-2.5 px-4 whitespace-nowrap"><VitalStatusBadge metric="INP" data={row.inp} /></td>
                    <td className="py-2.5 px-4 whitespace-nowrap"><VitalStatusBadge metric="CLS" data={row.cls} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Redirects & 404 Log */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-sand-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sand-200">
              <h2 className="font-semibold text-sm text-ink">404 Path Log (One-Click 301 Fix)</h2>
            </div>
            {redirectsData.notFoundLogs?.length > 0 ? (
              <div className="divide-y divide-sand-200">
                {redirectsData.notFoundLogs.map((log) => {
                  const targetVal = targetInputs[log.path] ?? '/lands/'
                  return (
                    <div key={log.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-brand-600">{log.path}</span>
                        <span className="tabular-nums text-ink-600 font-semibold">{log.hits} hits</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={targetVal}
                          onChange={(e) =>
                            setTargetInputs((prev) => ({ ...prev, [log.path]: e.target.value }))
                          }
                          aria-label={`Redirect target for ${log.path}`}
                          className="flex-1 min-w-0 rounded-lg border border-sand-300 bg-sand-50 px-3 py-1.5 text-xs font-mono text-ink"
                        />
                        <button
                          type="button"
                          onClick={() => handleCreateRedirect(log.path, targetVal)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-ink-700 transition cursor-pointer shrink-0"
                        >
                          <span>Map 301</span>
                          <ArrowRight size={12} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="p-6 text-xs sm:text-sm text-ink-500">
                Zero unresolved 404 paths logged.
              </p>
            )}
          </div>

          <div className="bg-white border border-sand-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sand-200">
              <h2 className="font-semibold text-sm text-ink">Active 301 Permanent Redirects</h2>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleCreateRedirect(newSource, newTarget)
              }}
              className="p-4 border-b border-sand-200 bg-sand-50 flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                placeholder="/old-path"
                aria-label="Source path for 301 redirect"
                className="flex-1 min-w-[120px] rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-xs font-mono text-ink"
                required
              />
              <input
                type="text"
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                placeholder="/lands/"
                aria-label="Target path for 301 redirect"
                className="flex-1 min-w-[120px] rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-xs font-mono text-ink"
                required
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold transition cursor-pointer shrink-0"
              >
                Add 301
              </button>
            </form>

            {redirectMsg && (
              <p className="px-4 py-2 text-xs text-forest-700 bg-forest-50 border-b border-forest-200">
                {redirectMsg}
              </p>
            )}

            <div className="overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-sand-50 text-ink-600 border-b border-sand-200">
                  <tr>
                    <th scope="col" className="py-2 px-4 font-semibold">Source</th>
                    <th scope="col" className="py-2 px-4 font-semibold">Target</th>
                    <th scope="col" className="py-2 px-4 font-semibold text-right">Hits</th>
                    <th scope="col" className="py-2 px-4 font-semibold text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-200">
                  {(redirectsData.redirects || []).map((r) => (
                    <tr key={r.id} className="hover:bg-sand-50">
                      <td className="py-2 px-4 font-mono text-ink">{r.source_path}</td>
                      <td className="py-2 px-4 font-mono text-ink-600">{r.target_path}</td>
                      <td className="py-2 px-4 text-right tabular-nums">{r.hits}</td>
                      <td className="py-2 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteRedirect(r.id)}
                          aria-label={`Delete redirect ${r.source_path}`}
                          className="p-1 text-ink-500 hover:text-brand-600 cursor-pointer"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
