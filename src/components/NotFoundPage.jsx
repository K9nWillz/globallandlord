import React from 'react'
import { ArrowLeft, Compass } from 'lucide-react'
import BrandMark from './BrandMark'
import Footer from './Footer'

export default function NotFoundPage({
  onGoHome,
  onOpenAllLands,
  onOpenContact,
  onOpenTerms,
  onOpenPrivacy,
}) {
  return (
    <div className="min-h-screen bg-sand-50 flex flex-col justify-between">
      <header className="sticky top-0 z-30 bg-sand-50/95 backdrop-blur-md border-b border-sand-200 shadow-xs">
        <div className="container-app h-20 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault()
              onGoHome?.()
            }}
            aria-label="GlobalLandlord Home"
          >
            <BrandMark light={false} compact />
          </a>
          <button
            type="button"
            onClick={() => onOpenContact?.()}
            className="px-4 py-2 bg-ink text-white rounded-full text-xs font-semibold hover:bg-ink-700 transition cursor-pointer"
          >
            Speak to an Advisor
          </button>
        </div>
      </header>

      <main className="container-app py-20 flex-1 flex items-center justify-center">
        <article className="max-w-lg w-full bg-white rounded-3xl border border-sand-200 p-8 sm:p-10 text-center shadow-sm">
          <div className="h-14 w-14 rounded-full bg-brand-50 text-brand-500 flex items-center justify-center mx-auto mb-5">
            <Compass size={26} aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-2">Error 404</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink tracking-tight">
            Page Not Found
          </h1>
          <p className="mt-3 text-sm sm:text-base text-ink-600 leading-relaxed">
            The land listing or page URL you requested could not be found or has moved. Explore our verified C of O estates across Abakaliki and Ebonyi State instead.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                onGoHome?.()
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-ink text-white text-xs sm:text-sm font-semibold hover:bg-ink-700 transition"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Return Home</span>
            </a>
            <a
              href="/lands/"
              onClick={(e) => {
                e.preventDefault()
                onOpenAllLands?.()
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-full bg-brand-500 text-white text-xs sm:text-sm font-semibold hover:bg-brand-600 transition"
            >
              Browse Verified Lands
            </a>
          </div>
        </article>
      </main>

      <Footer
        onOpenContact={onOpenContact}
        onOpenTerms={onOpenTerms}
        onOpenPrivacy={onOpenPrivacy}
        onOpenAllLands={onOpenAllLands}
        onGoHome={onGoHome}
      />
    </div>
  )
}
