import React, { Suspense, lazy, useEffect, useState, useCallback } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import FeaturedProperties from './components/FeaturedProperties'
import WhyChooseUs from './components/WhyChooseUs'
import DiscoverProperties from './components/DiscoverProperties'
import LandBuyerGuide from './components/LandBuyerGuide'
import SeoFaqSection from './components/SeoFaqSection'
import Agents from './components/Agents'
import Testimonials from './components/Testimonials'
import Footer from './components/Footer'
import PropertyModal from './components/PropertyModal'
import PropertyDetailPage from './components/PropertyDetailPage'
import AllLandsPage from './components/AllLandsPage'
import TermsOfServicePage from './components/TermsOfServicePage'
import PrivacyPolicyPage from './components/PrivacyPolicyPage'
import NotFoundPage from './components/NotFoundPage'
import { properties } from './data/listings'
import {
  getViewFromLocation,
  getPropertyFromUrl,
  getPropertyUrlPath,
  syncDocumentSeo,
} from './utils/seo'
import {
  initWebVitalsTracker,
  trackLeadAction,
  trackPageview,
  trackPropertyInspect,
} from './utils/tracker'

const LoginModal = lazy(() => import('./components/LoginModal'))
const ContactModal = lazy(() => import('./components/ContactModal'))
const AdminDashboard = lazy(() => import('./components/AdminDashboard'))

export default function App({ initialUrl } = {}) {
  const [currentView, setCurrentView] = useState(() => {
    if (initialUrl) {
      return getViewFromLocation(initialUrl, '', '')
    }
    if (typeof window !== 'undefined') {
      return getViewFromLocation(
        window.location.pathname,
        window.location.search,
        window.location.hash
      )
    }
    return 'home'
  })

  const [loginOpen, setLoginOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [selectedProperty, setSelectedProperty] = useState(() => {
    if (initialUrl) {
      return getPropertyFromUrl(initialUrl, '', '')
    }
    if (typeof window !== 'undefined') {
      return getPropertyFromUrl(
        window.location.pathname,
        window.location.search,
        window.location.hash
      )
    }
    return null
  })
  // Render standalone PropertyDetailPage on direct /lands/:slug/ load or SSR prerender; modal when inspecting from grid
  const [detailPageMode, setDetailPageMode] = useState(() => {
    if (initialUrl) {
      return Boolean(getPropertyFromUrl(initialUrl, '', ''))
    }
    if (typeof window !== 'undefined') {
      return Boolean(
        getPropertyFromUrl(
          window.location.pathname,
          window.location.search,
          window.location.hash
        )
      )
    }
    return false
  })
  const [toastMessage, setToastMessage] = useState('')

  // Favorites state starts empty on SSR/initial render and hydrates from localStorage post-mount
  const [favorites, setFavorites] = useState(() => new Set())

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('globallandlord_favorites')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed) && parsed.length > 0) {
            setFavorites(new Set(parsed))
          }
        }
      }
    } catch {
      // Quiet fallback for non-browser or restricted storage environments
    }
  }, [])

  // Synchronize document title, meta description, canonical URL, OpenGraph, robots, and JSON-LD schema
  useEffect(() => {
    syncDocumentSeo(currentView, selectedProperty)
  }, [currentView, selectedProperty])

  // Deferred cookie-free Web Vitals + initial pageview beacon
  useEffect(() => {
    if (typeof window === 'undefined') return
    initWebVitalsTracker(() => window.location.pathname || '/')
    const pathNow = window.location.pathname || '/'
    if (currentView !== 'admin' && currentView !== 'not-found') {
      trackPageview(pathNow, selectedProperty?.slug || null)
      if (selectedProperty) {
        trackPropertyInspect(selectedProperty, pathNow)
      }
    }
  }, [])

  // Toast notification helper
  const showToast = useCallback((msg) => {
    setToastMessage(msg)
    const timer = setTimeout(() => {
      setToastMessage('')
    }, 2800)
    return () => clearTimeout(timer)
  }, [])

  // Favorite toggle handler
  const handleToggleFavorite = useCallback((property) => {
    if (!property) return
    setFavorites((prev) => {
      const next = new Set(prev)
      const isFav = next.has(property.id)
      if (isFav) {
        next.delete(property.id)
        showToast(`Removed "${property.title}" from favorites`)
      } else {
        next.add(property.id)
        trackLeadAction('favorite_save', property.slug)
        showToast(`Added "${property.title}" to saved favorites!`)
      }
      try {
        if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
          localStorage.setItem('globallandlord_favorites', JSON.stringify(Array.from(next)))
        }
      } catch {
        // Storage full or restricted
      }
      return next
    })
  }, [showToast])

  // Share handler using clean, crawlable URL path (/lands/:slug/)
  const handleShare = useCallback(async (property) => {
    if (!property) return
    const propertyPath = getPropertyUrlPath(property)
    const shareUrl = `${window.location.origin}${propertyPath}`
    trackLeadAction('share_plot', property.slug)

    const shareData = {
      title: `${property.title} | GlobalLandlord`,
      text: `Check out ${property.title} (${property.address || 'Abakaliki, Ebonyi State'}) for ${property.price} on GlobalLandlord!`,
      url: shareUrl,
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
        showToast('Shared successfully!')
        return
      } catch (err) {
        if (err.name === 'AbortError') {
          return
        }
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl)
      } else {
        const textArea = document.createElement('textarea')
        textArea.value = shareUrl
        textArea.style.position = 'fixed'
        textArea.style.opacity = '0'
        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        document.execCommand('copy')
        document.body.removeChild(textArea)
      }
      showToast('Link copied to clipboard!')
    } catch {
      showToast('Could not copy link.')
    }
  }, [showToast])

  // Synchronize with browser History API (popstate) and legacy hash links (hashchange)
  useEffect(() => {
    const handleUrlChange = () => {
      const { pathname, search, hash } = window.location

      const matchedProperty = getPropertyFromUrl(pathname, search, hash)
      if (matchedProperty) {
        setSelectedProperty(matchedProperty)
        setDetailPageMode(true)
      } else {
        setSelectedProperty(null)
        setDetailPageMode(false)
      }

      const nextView = getViewFromLocation(pathname, search, hash)
      setCurrentView(nextView)
    }

    handleUrlChange()
    window.addEventListener('popstate', handleUrlChange)
    window.addEventListener('hashchange', handleUrlChange)

    return () => {
      window.removeEventListener('popstate', handleUrlChange)
      window.removeEventListener('hashchange', handleUrlChange)
    }
  }, [])

  const navigateToPath = (path, viewName) => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== path || window.location.search || window.location.hash) {
        window.history.pushState({}, '', path)
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
      if (viewName !== 'admin' && viewName !== 'not-found') {
        trackPageview(path, null)
      }
    }
    setSelectedProperty(null)
    setDetailPageMode(false)
    setCurrentView(viewName)
  }

  const goToHome = () => navigateToPath('/', 'home')
  const openAllLands = () => navigateToPath('/lands/', 'all-lands')
  const openTerms = () => navigateToPath('/terms/', 'terms')
  const openPrivacy = () => navigateToPath('/privacy/', 'privacy')

  const openLogin = () => setLoginOpen(true)
  const closeLogin = () => setLoginOpen(false)
  const openContact = () => setContactOpen(true)
  const closeContact = () => setContactOpen(false)

  const selectProperty = (property, openStandalone = false) => {
    const fullProperty =
      properties.find((p) => p.id === property?.id || p.slug === property?.slug) || property
    setSelectedProperty(fullProperty)
    setDetailPageMode(Boolean(openStandalone))

    if (typeof window !== 'undefined' && fullProperty) {
      const cleanPropertyPath = getPropertyUrlPath(fullProperty)
      window.history.pushState({}, '', cleanPropertyPath)
      trackPropertyInspect(fullProperty, cleanPropertyPath)
      if (openStandalone) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }
  }

  const closeProperty = () => {
    setSelectedProperty(null)
    setDetailPageMode(false)
    if (typeof window !== 'undefined') {
      const fallbackPath = currentView === 'all-lands' ? '/lands/' : '/'
      window.history.pushState({}, '', fallbackPath)
    }
  }

  return (
    <div className="min-h-screen bg-sand-50 overflow-x-hidden w-full text-ink font-body">

      {/* Floating Global Action Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-gray-900 text-white text-xs sm:text-sm font-semibold px-5 py-3 rounded-xl shadow-2xl border border-gray-700 flex items-center gap-2 transition-all">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* VIEW: Protected Admin Core Trackers (/admin/) */}
      {currentView === 'admin' && (
        <Suspense fallback={<div className="p-8 text-center text-sm text-ink-500">Loading admin trackers…</div>}>
          <AdminDashboard onGoHome={goToHome} />
        </Suspense>
      )}

      {/* VIEW: 404 Not Found */}
      {currentView === 'not-found' && (
        <NotFoundPage
          onGoHome={goToHome}
          onOpenAllLands={openAllLands}
          onOpenContact={openContact}
          onOpenTerms={openTerms}
          onOpenPrivacy={openPrivacy}
        />
      )}

      {/* VIEW: Direct / Prerendered Property Detail Page (/lands/:slug/) */}
      {currentView === 'all-lands' && selectedProperty && detailPageMode && (
        <PropertyDetailPage
          property={selectedProperty}
          onGoHome={goToHome}
          onOpenAllLands={openAllLands}
          onSelectProperty={(prop) => selectProperty(prop, true)}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onShare={handleShare}
          onOpenContact={openContact}
          onOpenTerms={openTerms}
          onOpenPrivacy={openPrivacy}
        />
      )}

      {/* VIEW: All Lands Catalog (/lands/) */}
      {currentView === 'all-lands' && !(selectedProperty && detailPageMode) && (
        <AllLandsPage
          onGoHome={goToHome}
          onSelectProperty={(prop) => selectProperty(prop, false)}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onShare={handleShare}
          onOpenContact={openContact}
          onOpenTerms={openTerms}
          onOpenPrivacy={openPrivacy}
        />
      )}

      {/* VIEW: Terms of Service (/terms/) */}
      {currentView === 'terms' && (
        <TermsOfServicePage
          onGoHome={goToHome}
          onOpenContact={openContact}
          onOpenAllLands={openAllLands}
          onOpenPrivacy={openPrivacy}
        />
      )}

      {/* VIEW: Privacy Policy (/privacy/) */}
      {currentView === 'privacy' && (
        <PrivacyPolicyPage
          onGoHome={goToHome}
          onOpenContact={openContact}
          onOpenAllLands={openAllLands}
          onOpenTerms={openTerms}
        />
      )}

      {/* VIEW: Home View (/) */}
      {currentView === 'home' && (
        <>
          <Navbar
            onOpenLogin={openLogin}
            onOpenContact={openContact}
            onOpenAllLands={openAllLands}
            onGoHome={goToHome}
            currentView={currentView}
          />

          <main>
            <Hero
              onOpenAllLands={openAllLands}
              onOpenContact={openContact}
              onTrackAction={(action) => trackLeadAction(action, null, '/')}
            />

            <FeaturedProperties
              onSelectProperty={(prop) => selectProperty(prop, false)}
              onViewAllLands={openAllLands}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onShare={handleShare}
            />

            <WhyChooseUs />

            <DiscoverProperties
              onSelectProperty={(prop) => selectProperty(prop, false)}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onShare={handleShare}
            />

            <LandBuyerGuide
              onViewAllLands={openAllLands}
              onOpenContact={openContact}
              onSelectProperty={(prop) => selectProperty(prop, true)}
            />

            <Agents />

            <Testimonials />

            <SeoFaqSection
              onOpenContact={openContact}
            />
          </main>

          <Footer
            onOpenContact={openContact}
            onOpenTerms={openTerms}
            onOpenPrivacy={openPrivacy}
            onOpenAllLands={openAllLands}
            onGoHome={goToHome}
          />
        </>
      )}

      {/* ==================== LOGIN MODAL ==================== */}
      {loginOpen && (
        <Suspense fallback={null}>
          <LoginModal open={loginOpen} onClose={closeLogin} />
        </Suspense>
      )}

      {/* ==================== PROPERTY MODAL (Quick Inspection Overlay) ==================== */}
      {!detailPageMode && (
        <PropertyModal
          property={selectedProperty}
          onClose={closeProperty}
          isFavorite={selectedProperty ? favorites.has(selectedProperty.id) : false}
          onToggleFavorite={handleToggleFavorite}
          onShare={handleShare}
          onViewAllLands={openAllLands}
          onLeadAction={(action, prop) => trackLeadAction(action, prop?.slug || null)}
        />
      )}

      {/* ==================== CONTACT MODAL ==================== */}
      {contactOpen && (
        <Suspense fallback={null}>
          <ContactModal open={contactOpen} onClose={closeContact} />
        </Suspense>
      )}

    </div>
  )
}