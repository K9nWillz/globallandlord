import React from 'react'
import { landBuyerGuideSteps, properties } from '../data/listings'
import { getPropertyUrlPath } from '../utils/seo'
import { trackLeadAction } from '../utils/tracker'

export default function LandBuyerGuide({ onViewAllLands, onOpenContact, onSelectProperty }) {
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

        {/* Answer-First Factual Summary for AI & Human Scanners */}
        <div className="max-w-4xl mx-auto mt-6 bg-sand-50 border border-sand-200 rounded-2xl p-5 sm:p-6 text-sm sm:text-base text-ink-700 leading-relaxed">
          <strong className="text-ink">Direct Summary:</strong> Buying verified land in Abakaliki and Ebonyi State takes four steps: select a growth corridor (GRA, Centenary City, International Market, or Ntezi), chart the survey coordinates at the Ebonyi State Ministry of Lands, pay exclusively into corporate bank accounts, and receive numbered boundary beacons plus a Deed of Assignment.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 mt-10">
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

        {/* Ebonyi Estate Comparison Table (GEO / AI Zero-Click Comparison) */}
        <div className="mt-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display text-2xl font-semibold text-ink">
                How do Abakaliki and Ebonyi land estates compare by price and title?
              </h3>
              <p className="text-sm text-ink-600 mt-1">
                Verified residential, commercial, and land-banking layouts with transparent title documentation.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto border border-sand-200 rounded-2xl bg-white">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-sand-100 text-ink">
                <tr>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Estate Portfolio</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Corridor / City</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Price</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Plots Available</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Layout Area</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Title Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-200">
                {properties.map((prop) => (
                  <tr key={prop.id} className="hover:bg-sand-50 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-ink">
                      <a
                        href={getPropertyUrlPath(prop)}
                        onClick={(e) => {
                          if (onSelectProperty) {
                            e.preventDefault()
                            onSelectProperty(prop)
                          }
                        }}
                        className="hover:text-brand-500 underline decoration-sand-300 underline-offset-2"
                      >
                        {prop.title}
                      </a>
                    </td>
                    <td className="py-3.5 px-4 text-ink-600">{prop.address}</td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-brand-600 whitespace-nowrap">{prop.price}</td>
                    <td className="py-3.5 px-4 tabular-nums text-ink-700 whitespace-nowrap">{prop.plots} plots</td>
                    <td className="py-3.5 px-4 tabular-nums text-ink-600 whitespace-nowrap">{prop.area}</td>
                    <td className="py-3.5 px-4 text-forest-700 font-medium">{prop.titleDeed.split('(')[0].trim()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* High-Trust Callout Strip for Diaspora & Local Buyers */}
        <div className="mt-10 bg-ink text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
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
              onClick={() => trackLeadAction('whatsapp_click', null)}
              className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-body font-semibold text-xs sm:text-sm rounded-full transition whitespace-nowrap"
            >
              Request Title Verification
            </a>
            {onOpenContact && (
              <button
                type="button"
                onClick={() => {
                  trackLeadAction('book_walk_click', null)
                  onOpenContact()
                }}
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
