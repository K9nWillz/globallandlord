import React, { useState } from 'react'
import { seoFaqs } from '../data/listings'
import { trackLeadAction } from '../utils/tracker'

export default function SeoFaqSection({ onOpenContact }) {
  // Keep the first two high-intent FAQs expanded by default for immediate user & crawler visibility
  const [openIds, setOpenIds] = useState(() => new Set(['faq-1', 'faq-2']))

  const toggleFaq = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const allExpanded = openIds.size === seoFaqs.length

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenIds(new Set(['faq-1']))
    } else {
      setOpenIds(new Set(seoFaqs.map((f) => f.id)))
    }
  }

  return (
    <section
      id="faq"
      aria-labelledby="faq-section-heading"
      className="py-20 bg-white border-t border-sand-200 scroll-mt-24"
    >
      <div className="container-app max-w-4xl mx-auto">
        <div className="section-title">
          <p className="text-xs font-body font-bold uppercase tracking-widest text-brand-500 mb-2">
            Frequently Asked Questions
          </p>
          <h2 id="faq-section-heading" className="text-balance">
            <span>Got</span> Questions?
          </h2>
          <p className="max-w-2xl mx-auto">
            Direct answers on buying verified residential and commercial plots in Abakaliki, Ntezi, and Centenary City from Nigeria or the diaspora.
          </p>
        </div>

        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={handleToggleAll}
            className="text-xs font-body font-semibold text-ink-600 hover:text-brand-500 transition cursor-pointer"
          >
            {allExpanded ? 'Collapse Answers' : 'Expand All Answers'}
          </button>
        </div>

        <div className="divide-y divide-sand-200 border-t border-b border-sand-200">
          {seoFaqs.map((faq, idx) => {
            const isOpen = openIds.has(faq.id)
            return (
              <div key={faq.id} className="py-5">
                <h3>
                  <button
                    type="button"
                    onClick={() => toggleFaq(faq.id)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${faq.id}`}
                    className="w-full flex items-start justify-between gap-4 text-left font-body font-bold text-base sm:text-lg text-ink hover:text-brand-500 transition cursor-pointer"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="text-xs font-extrabold text-brand-500 tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{faq.question}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-gray-600 font-normal text-xl leading-none shrink-0 mt-0.5 select-none"
                    >
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-answer-${faq.id}`}
                  className={isOpen ? 'mt-3 pl-7 pr-4 block' : 'hidden'}
                >
                  <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-sand-50 rounded-2xl p-5 border border-sand-200">
          <p className="text-sm text-ink-600">
            Have a specific question about C of O charting, survey beacons, or diaspora power of attorney?
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="https://wa.me/2349015075960?text=Hello%20Christian%2C%20I%20have%20a%20question%20about%20buying%20verified%20land%20in%20Abakaliki%2C%20Ebonyi%20State."
              target="_blank"
              rel="noreferrer"
              onClick={() => trackLeadAction('whatsapp_click', null)}
              className="px-5 py-2.5 bg-forest-700 hover:bg-forest-800 text-white font-body font-semibold text-xs rounded-full transition whitespace-nowrap"
            >
              Ask on WhatsApp
            </a>
            {onOpenContact && (
              <button
                type="button"
                onClick={() => {
                  trackLeadAction('advisor_modal_open', null)
                  onOpenContact()
                }}
                className="px-5 py-2.5 bg-ink hover:bg-ink-700 text-white font-body font-semibold text-xs rounded-full transition cursor-pointer whitespace-nowrap"
              >
                Contact Consultant
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
