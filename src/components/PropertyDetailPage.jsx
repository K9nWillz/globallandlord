import React from 'react'
import { ExternalLink, Heart, Share2, Phone, MessageCircle, ArrowLeft, ShieldCheck } from 'lucide-react'
import { properties } from '../data/listings'
import { getPropertyUrlPath } from '../utils/seo'
import { trackLeadAction } from '../utils/tracker'
import BrandMark from './BrandMark'
import Footer from './Footer'

export default function PropertyDetailPage({
  property,
  onGoHome,
  onOpenAllLands,
  onSelectProperty,
  favorites = new Set(),
  onToggleFavorite,
  onShare,
  onOpenContact,
  onOpenTerms,
  onOpenPrivacy,
}) {
  if (!property) return null

  const isFavorite = favorites.has(property.id)
  const imgBase = property.img?.replace(/\.(jpe?g|png|webp)$/i, '')
  const whatsappMessage = encodeURIComponent(
    `Hello Christian, I am inquiring about ${property.title} (${property.address}) listed at ${property.price}. Please share survey charting coordinates and inspection dates.`
  )

  return (
    <div className="min-h-screen bg-sand-50 flex flex-col justify-between">
      <header className="sticky top-0 z-30 bg-sand-50/95 backdrop-blur-md border-b border-sand-200 shadow-xs">
        <div className="container-app h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                onGoHome?.()
              }}
              aria-label="GlobalLandlord Home"
              className="whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BrandMark light={false} compact />
            </a>
            <nav aria-label="Breadcrumb & Utility Navigation" className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-ink-700 overflow-x-auto">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  onGoHome?.()
                }}
                className="hover:text-brand-500 whitespace-nowrap shrink-0 transition"
              >
                Home
              </a>
              <a
                href="/lands/"
                onClick={(e) => {
                  e.preventDefault()
                  onOpenAllLands?.()
                }}
                className="hover:text-brand-500 whitespace-nowrap shrink-0 transition font-semibold text-ink"
              >
                All Lands
              </a>
              <a
                href="/terms/"
                onClick={(e) => {
                  e.preventDefault()
                  onOpenTerms?.()
                }}
                className="hidden sm:inline-block hover:text-brand-500 whitespace-nowrap shrink-0 transition"
              >
                Title Terms
              </a>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => {
              trackLeadAction('advisor_modal_open', property.slug)
              onOpenContact?.()
            }}
            className="px-4 py-2 bg-ink hover:bg-ink-700 text-white rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            Book Site Walk
          </button>
        </div>
      </header>

      <main className="container-app py-10 md:py-14 max-w-5xl mx-auto flex-1">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-ink-600">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault()
              onGoHome?.()
            }}
            className="hover:text-brand-500 transition"
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          <a
            href="/lands/"
            onClick={(e) => {
              e.preventDefault()
              onOpenAllLands?.()
            }}
            className="hover:text-brand-500 transition"
          >
            All Land Listings
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink font-semibold truncate">{property.title}</span>
        </nav>

        <article className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
          <div className="relative aspect-[16/9] bg-sand-100">
            <picture>
              {imgBase && (
                <source
                  type="image/webp"
                  srcSet={`${imgBase}-640.webp 640w, ${imgBase}.webp 1024w`}
                  sizes="(max-width: 768px) 100vw, 1024px"
                />
              )}
              <img
                src={property.img}
                alt={property.imageAlt || `${property.title} located at ${property.address}`}
                width={1024}
                height={576}
                loading="eager"
                decoding="sync"
                fetchpriority="high"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </picture>
            <div className="absolute bottom-4 left-4 bg-ink/90 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm sm:text-base font-bold tabular-nums shadow-md">
              {property.price}
            </div>
          </div>

          <div className="p-6 sm:p-10 space-y-8">
            <header className="border-b border-sand-200 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-forest-700">
                  <ShieldCheck size={16} aria-hidden="true" />
                  <span>{property.titleDeed || 'C of O Available'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{property.state} State</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onShare?.(property)}
                    aria-label={`Share ${property.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sand-100 hover:bg-sand-200 text-ink text-xs font-semibold transition cursor-pointer"
                  >
                    <Share2 size={14} aria-hidden="true" />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite?.(property)}
                    aria-label={isFavorite ? `Remove ${property.title} from saved` : `Save ${property.title}`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      isFavorite
                        ? 'bg-brand-50 text-brand-600 border border-brand-200'
                        : 'bg-sand-100 hover:bg-sand-200 text-ink'
                    }`}
                  >
                    <Heart size={14} className={isFavorite ? 'fill-brand-500 text-brand-500' : ''} aria-hidden="true" />
                    <span>{isFavorite ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink mt-3 tracking-tight text-balance">
                {property.title} — Verified Land in {property.city || 'Abakaliki'}
              </h1>

              {/* Answer-First GEO Summary Block */}
              <p className="mt-4 text-base text-ink-700 leading-relaxed bg-sand-50 p-4 sm:p-5 rounded-2xl border border-sand-200">
                <strong>Quick Summary:</strong> {property.title} at {property.address} offers{' '}
                {property.plots} surveyed plots ({property.area}) priced at {property.price} with{' '}
                {property.titleDeed}. {property.description} Both local and diaspora buyers receive verifiable
                Ministry of Lands charting coordinates and instant physical survey beacon allocation upon closing.
              </p>

              <p className="mt-4 text-xs text-ink-500">
                Reviewed by <strong className="text-ink">Christian Onuoha</strong>, Principal Real Estate Consultant · Updated December 2026
              </p>
            </header>

            <section aria-labelledby="detail-specs-heading">
              <h2 id="detail-specs-heading" className="font-display text-2xl font-semibold text-ink mb-4">
                What is the title status, price, and plot size of {property.title}?
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-sand-50 p-4 rounded-xl border border-sand-200">
                  <span className="block text-ink-500">Price</span>
                  <span className="text-sm font-bold text-ink tabular-nums mt-1 block">{property.price}</span>
                </div>
                <div className="bg-sand-50 p-4 rounded-xl border border-sand-200">
                  <span className="block text-ink-500">Available Supply</span>
                  <span className="text-sm font-bold text-ink tabular-nums mt-1 block">{property.plots} Plots</span>
                </div>
                <div className="bg-sand-50 p-4 rounded-xl border border-sand-200">
                  <span className="block text-ink-500">Total Layout Area</span>
                  <span className="text-sm font-bold text-ink tabular-nums mt-1 block">{property.area}</span>
                </div>
                <div className="bg-sand-50 p-4 rounded-xl border border-sand-200">
                  <span className="block text-ink-500">Title Document</span>
                  <span className="text-sm font-bold text-forest-700 mt-1 block">{property.titleDeed}</span>
                </div>
              </div>

              {property.features?.length > 0 && (
                <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-ink-700">
                  {property.features.map((feat, i) => (
                    <li key={i} className="flex items-center gap-2.5 bg-sand-50/70 px-3.5 py-2.5 rounded-xl border border-sand-200/80">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-500 shrink-0" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {property.landmarks?.length > 0 && (
              <section aria-labelledby="detail-landmarks-heading">
                <h2 id="detail-landmarks-heading" className="font-display text-2xl font-semibold text-ink mb-4">
                  Which Abakaliki landmarks are near {property.title}?
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-ink-700 bg-gold-50/60 border border-gold-200 rounded-2xl p-5">
                  {property.landmarks.map((lm, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold-600 mt-2 shrink-0" aria-hidden="true" />
                      <span>{lm}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="detail-comparison-heading">
              <h2 id="detail-comparison-heading" className="font-display text-2xl font-semibold text-ink mb-4">
                How does {property.title} compare with other Ebonyi estates?
              </h2>
              <div className="overflow-x-auto border border-sand-200 rounded-2xl">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-sand-100 text-ink">
                    <tr>
                      <th scope="col" className="py-3 px-4 font-semibold">Estate</th>
                      <th scope="col" className="py-3 px-4 font-semibold">Location</th>
                      <th scope="col" className="py-3 px-4 font-semibold">Price</th>
                      <th scope="col" className="py-3 px-4 font-semibold">Plots</th>
                      <th scope="col" className="py-3 px-4 font-semibold">Title Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-200 bg-white">
                    {properties.map((item) => {
                      const isCurrent = item.id === property.id
                      return (
                        <tr key={item.id} className={isCurrent ? 'bg-brand-50/50 font-medium' : 'hover:bg-sand-50'}>
                          <td className="py-3 px-4">
                            {isCurrent ? (
                              <span className="font-bold text-brand-600">{item.title} (Viewing)</span>
                            ) : (
                              <a
                                href={getPropertyUrlPath(item)}
                                onClick={(e) => {
                                  if (onSelectProperty) {
                                    e.preventDefault()
                                    onSelectProperty(item, true)
                                  }
                                }}
                                className="text-ink hover:text-brand-500 font-semibold underline decoration-sand-300 underline-offset-2"
                              >
                                {item.title}
                              </a>
                            )}
                          </td>
                          <td className="py-3 px-4 text-ink-600">{item.city}, {item.state}</td>
                          <td className="py-3 px-4 tabular-nums font-semibold text-ink">{item.price}</td>
                          <td className="py-3 px-4 tabular-nums text-ink-600">{item.plots} plots</td>
                          <td className="py-3 px-4 text-forest-700">{item.titleDeed.split('(')[0].trim()}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-labelledby="detail-verify-heading" className="bg-sand-50 rounded-2xl p-5 sm:p-6 border border-sand-200">
              <h2 id="detail-verify-heading" className="font-display text-xl font-semibold text-ink mb-2">
                How can local or diaspora buyers verify this title independently?
              </h2>
              <p className="text-sm text-ink-700 leading-relaxed">
                Request our estate survey coordinates via WhatsApp or office consultation, then chart the coordinates at the Ebonyi State Ministry of Lands and Survey in Abakaliki under statutory frameworks including the{' '}
                <a
                  href="https://placng.org/lawsofnigeria/laws/L5.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-600 hover:underline inline-flex items-center gap-1 font-medium"
                >
                  Nigerian Land Use Act (Cap L5 LFN)
                  <ExternalLink size={12} aria-hidden="true" />
                </a>{' '}
                and client privacy standards enforced by the{' '}
                <a
                  href="https://ndpc.gov.ng/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-600 hover:underline inline-flex items-center gap-1 font-medium"
                >
                  Nigeria Data Protection Commission (NDPC)
                  <ExternalLink size={12} aria-hidden="true" />
                </a>.
              </p>
            </section>

            <div className="pt-4 border-t border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <a
                href="/lands/"
                onClick={(e) => {
                  e.preventDefault()
                  onOpenAllLands?.()
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 border border-sand-300 text-ink rounded-full text-xs sm:text-sm font-semibold hover:bg-sand-100 transition"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Back to All Land Listings</span>
              </a>

              <div className="flex w-full sm:w-auto gap-2.5">
                <a
                  href={`https://wa.me/2349015075960?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackLeadAction('whatsapp_click', property.slug)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 bg-forest-700 hover:bg-forest-800 text-white rounded-full text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
                <a
                  href="tel:+2349015075960"
                  onClick={() => trackLeadAction('call_click', property.slug)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-full text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <Phone size={15} aria-hidden="true" />
                  <span>Call Consultant</span>
                </a>
              </div>
            </div>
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
