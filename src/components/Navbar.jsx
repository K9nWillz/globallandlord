import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { navLinks } from '../data/listings'
import { trackLeadAction } from '../utils/tracker'
import BrandMark from './BrandMark'

export default function Navbar({
  onOpenContact,
  onOpenAllLands,
  onGoHome,
  currentView = 'home',
}) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeId, setActiveId] = useState('properties')

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollToSectionOnHome = (sectionId) => {
    const cleanId = sectionId.replace(/^#/, '')
    if (currentView !== 'home' && onGoHome) {
      onGoHome()
      setTimeout(() => {
        document.getElementById(cleanId)?.scrollIntoView({ behavior: 'smooth' })
      }, 150)
    } else {
      document.getElementById(cleanId)?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleLinkClick = (link, e) => {
    e.preventDefault()
    setMobileOpen(false)
    setActiveId(link.id)

    if (link.id === 'properties') {
      if (currentView !== 'home' && onOpenAllLands) {
        onOpenAllLands()
      } else {
        scrollToSectionOnHome('listings')
      }
      return
    }

    if (link.id === 'progress') {
      scrollToSectionOnHome('buyer-guide')
      return
    }

    if (link.id === 'title-guide') {
      scrollToSectionOnHome('faq')
      return
    }

    if (link.id === 'contact') {
      scrollToSectionOnHome('contact')
    }
  }

  const handleLogoClick = (e) => {
    e.preventDefault()
    setMobileOpen(false)
    setActiveId('properties')
    if (onGoHome) {
      onGoHome()
    }
  }

  const isLightBar = scrolled || currentView !== 'home'

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isLightBar
          ? 'bg-sand-50/95 backdrop-blur-md border-b border-sand-200 shadow-xs'
          : 'bg-transparent'
      }`}
    >
      <div className="container-app flex items-center justify-between gap-4 lg:gap-8 h-16 md:h-[86px]">
        {/* Zone 1: Golden sun-arc emblem + two-line wordmark */}
        <a
          href="/"
          onClick={handleLogoClick}
          aria-label="GlobalLandlord Home"
          className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded-md"
        >
          <BrandMark light={!isLightBar} compact={false} />
        </a>

        {/* Zone 2: Centered 4-link navigation */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8 lg:gap-11">
          {navLinks.map((link) => {
            const isActive = activeId === link.id
            return (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => handleLinkClick(link, e)}
                className="relative font-body text-[15px] font-medium text-ink hover:text-brand-500 transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1"
              >
                {link.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 -bottom-1 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-brand-500"
                  />
                )}
              </a>
            )
          })}
        </nav>

        {/* Zone 3: Speak to an Advisor pill button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false)
              trackLeadAction('advisor_modal_open', null, '/')
              onOpenContact?.()
            }}
            className={`hidden md:inline-flex items-center justify-center rounded-full px-6 py-2.5 text-[14px] font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
              isLightBar
                ? 'bg-ink text-sand-50 hover:bg-ink-700 shadow-xs'
                : 'bg-[rgba(40,44,36,0.72)] hover:bg-[rgba(27,30,24,0.88)] backdrop-blur-md border border-white/25 text-[#F6F5F0] shadow-sm'
            }`}
          >
            Speak to an Advisor
          </button>

          <button
            type="button"
            className={`md:hidden inline-flex items-center justify-center h-10 w-10 rounded-full transition cursor-pointer ${
              isLightBar
                ? 'bg-sand-100 text-ink hover:bg-sand-200'
                : 'bg-[rgba(40,44,36,0.72)] backdrop-blur-md border border-white/25 text-white hover:bg-[rgba(27,30,24,0.88)]'
            }`}
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-nav"
          >
            {mobileOpen ? <X size={20} strokeWidth={2} /> : <Menu size={20} strokeWidth={2} />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer (Always present in initial DOM for crawlability & zero-JS nav discovery) */}
      <nav
        id="mobile-primary-nav"
        aria-label="Mobile Navigation"
        aria-hidden={!mobileOpen}
        className={`md:hidden bg-sand-50 border-t border-sand-200 px-5 py-5 space-y-2 shadow-lg ${
          mobileOpen ? 'block' : 'hidden'
        }`}
      >
        {navLinks.map((link) => {
          const isActive = activeId === link.id
          return (
            <a
              key={link.id}
              href={link.href}
              onClick={(e) => handleLinkClick(link, e)}
              className={`flex items-center justify-between px-3 py-3 rounded-xl font-body text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-50 text-brand-500 font-semibold'
                  : 'text-ink hover:bg-sand-100'
              }`}
            >
              <span>{link.label}</span>
              {isActive && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-500" />}
            </a>
          )
        })}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false)
              trackLeadAction('advisor_modal_open', null, '/')
              onOpenContact?.()
            }}
            className="w-full rounded-full bg-ink text-sand-50 hover:bg-ink-700 py-3 px-5 text-sm font-medium transition cursor-pointer"
          >
            Speak to an Advisor
          </button>
        </div>
      </nav>
    </header>
  )
}