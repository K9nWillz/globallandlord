const TRACK_ENDPOINT = '/api/track'

let vitalsInstalled = false

function sendPayload(payload) {
  if (typeof window === 'undefined') return
  const pathname = window.location?.pathname || '/'
  if (pathname.startsWith('/admin')) return

  try {
    const body = JSON.stringify(payload)
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      if (navigator.sendBeacon(TRACK_ENDPOINT, blob)) {
        return
      }
    }
    fetch(TRACK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {})
  } catch {
    // Silent best-effort analytics
  }
}

export function trackPageview(route, propertySlug = null) {
  if (typeof window === 'undefined') return
  const cleanRoute = route || window.location.pathname || '/'
  if (cleanRoute.startsWith('/admin')) return

  sendPayload({
    event_type: 'pageview',
    route: cleanRoute,
    property_slug: propertySlug || null,
    referrer: document.referrer || '',
  })
}

export function trackPropertyInspect(property, route) {
  if (!property) return
  const cleanRoute =
    route || (typeof window !== 'undefined' ? window.location.pathname : '/')
  if (cleanRoute.startsWith('/admin')) return

  sendPayload({
    event_type: 'property_inspect',
    route: cleanRoute,
    property_slug: property.slug || String(property.id),
    action_label: `Inspect: ${property.title}`,
    referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
  })
}

export function trackLeadAction(actionLabel, propertySlug = null, route = null) {
  if (typeof window === 'undefined') return
  const cleanRoute = route || window.location.pathname || '/'
  if (cleanRoute.startsWith('/admin')) return

  sendPayload({
    event_type: 'lead_action',
    route: cleanRoute,
    property_slug: propertySlug || null,
    action_label: String(actionLabel || 'lead_click').slice(0, 80),
    referrer: document.referrer || '',
  })
}

export function initWebVitalsTracker(getCurrentRoute) {
  if (vitalsInstalled || typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
    return
  }
  vitalsInstalled = true

  let lcpValue = null
  let clsValue = 0
  let clsSessionValue = 0
  let clsSessionEntries = []
  let inpValue = null
  let sent = false

  try {
    const lcpObs = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      const last = entries[entries.length - 1]
      if (last && Number.isFinite(last.startTime)) {
        lcpValue = Number(last.startTime.toFixed(1))
      }
    })
    lcpObs.observe({ type: 'largest-contentful-paint', buffered: true })
  } catch {
    // Unsupported browser observer
  }

  try {
    const clsObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue
        const first = clsSessionEntries[0]
        const prev = clsSessionEntries[clsSessionEntries.length - 1]
        if (
          clsSessionEntries.length > 0 &&
          entry.startTime - prev.startTime < 1000 &&
          entry.startTime - first.startTime < 5000
        ) {
          clsSessionValue += entry.value
          clsSessionEntries.push(entry)
        } else {
          clsSessionValue = entry.value
          clsSessionEntries = [entry]
        }
        if (clsSessionValue > clsValue) {
          clsValue = Number(clsSessionValue.toFixed(4))
        }
      }
    })
    clsObs.observe({ type: 'layout-shift', buffered: true })
  } catch {
    // Unsupported browser observer
  }

  try {
    const inpObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.interactionId && Number.isFinite(entry.duration)) {
          if (inpValue === null || entry.duration > inpValue) {
            inpValue = Number(entry.duration.toFixed(1))
          }
        }
      }
    })
    inpObs.observe({ type: 'event', durationThreshold: 16, buffered: true })
  } catch {
    try {
      const fidObs = new PerformanceObserver((list) => {
        const first = list.getEntries()[0]
        if (first && Number.isFinite(first.processingStart - first.startTime)) {
          inpValue = Number((first.processingStart - first.startTime).toFixed(1))
        }
      })
      fidObs.observe({ type: 'first-input', buffered: true })
    } catch {
      // Unsupported browser observer
    }
  }

  const flushVitals = () => {
    if (sent) return
    const route = typeof getCurrentRoute === 'function' ? getCurrentRoute() : window.location.pathname || '/'
    if (!route || route.startsWith('/admin')) return

    const metrics = []
    if (lcpValue !== null) metrics.push({ name: 'LCP', value: lcpValue })
    if (inpValue !== null) metrics.push({ name: 'INP', value: inpValue })
    metrics.push({ name: 'CLS', value: Number(clsValue.toFixed(4)) })

    if (metrics.length > 0) {
      sent = true
      sendPayload({
        event_type: 'web_vitals',
        route,
        metrics,
      })
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushVitals()
    }
  })
  window.addEventListener('pagehide', flushVitals)
}
