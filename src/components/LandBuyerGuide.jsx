import React from 'react'
import { landBuyerGuideSteps } from '../data/listings'

export default function LandBuyerGuide({ onViewAllLands, onOpenContact }) {
  const whatsappGuideMsg = encodeURIComponent(
    'Hello Christian, I would like to learn more about verifying C of O titles and acquiring land in Abakaliki, Ebonyi State.'
  )

  return (
    <section
      id="buyer-guide"
      aria-labelledby="buyer-guide-heading"
      className="py-20 bg-white border-t border-sand-200 scroll-mt-24"
    >
      <div className="container-app">
        <div className="section-title max-w-3xl mx-auto">
          <h2 id="buyer-guide-heading" className="text-balance">
            <span>How to Buy</span> Verified Land
          </h2>
          <p className="text-base text-ink-600 leading-relaxed">
            Whether you live in Ebonyi State, across Nigeria, or in the diaspora (UK, US, Europe, Canada), our four-step verification and allocation guide ensures 100% legal ownership with zero community disputes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 mt-12">
          {landBuyerGuideSteps.map((item) => (
            <article
              key={item.step}
              className="bg-sand-50 rounded-2xl p-6 sm:p-8 border border-sand-200 flex flex-col justify-between hover:border-sand-300 transition"
            >
              <div>
                <div className="flex items-baseline justify-between gap-4 pb-4 mb-4 border-b border-sand-200">
                  <span className="font-display font-bold text-2xl text-brand-500 tabular-nums">
                    {item.step}.
                  </span>
                  <span className="text-xs text-ink-500 font-medium text-right">
                    {item.subtitle}
                  </span>
                </div>
                <h3 className="font-body font-bold text-lg sm:text-xl text-ink mb-3">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* High-Trust Callout Strip for Diaspora & Local Buyers */}
        <div className="mt-10 bg-ink text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-gold-400 mb-2">
              <span>Ebonyi Ministry of Lands Verifiable</span>
              <span aria-hidden="true">·</span>
              <span>Scheduled Physical Site Walks</span>
              <span aria-hidden="true">·</span>
              <span>Instant Beacon Allocation</span>
            </div>
            <h3 className="font-display font-semibold text-xl sm:text-2xl text-white">
              Ready to inspect or chart coordinates for a plot in Abakaliki?
            </h3>
            <p className="text-sm text-sand-200 mt-1">
              Request survey coordinates or schedule an on-site inspection of Noble Estate (GRA), Centenary City, International Market Corridor, or Ntezi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 w-full lg:w-auto">
            {onViewAllLands && (
              <button
                type="button"
                onClick={onViewAllLands}
                className="px-6 py-3 bg-[#ECEAE0] text-ink hover:bg-white font-body font-semibold text-xs sm:text-sm rounded-full transition cursor-pointer whitespace-nowrap"
              >
                Explore Ebonyi Estates
              </button>
            )}
            <a
              href={`https://wa.me/2349015075960?text=${whatsappGuideMsg}`}
              target="_blank"
              rel="noreferrer"
              className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-body font-semibold text-xs sm:text-sm rounded-full transition whitespace-nowrap"
            >
              Request Title Verification
            </a>
            {onOpenContact && (
              <button
                type="button"
                onClick={onOpenContact}
                className="px-5 py-3 border border-white/30 hover:border-white text-white font-body font-semibold text-xs sm:text-sm rounded-full transition cursor-pointer whitespace-nowrap"
              >
                Book Inspection
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
