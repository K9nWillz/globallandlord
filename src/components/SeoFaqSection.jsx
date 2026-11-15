import React, { useState } from 'react'
import { seoFaqs } from '../data/listings'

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
      className="py-20 bg-white border-t border-gray-100"
    >
      <div className="container-app max-w-4xl mx-auto">
        <div className="section-title">
          <p className="text-xs font-display font-bold uppercase tracking-widest text-brand-500 mb-2">
            Frequently Asked Questions
          </p>
          <h2 id="faq-section-heading" className="text-balance">
            <span>Ebonyi Land</span> &amp; C of O Verification FAQs
          </h2>
          <p className="max-w-2xl mx-auto">
            Direct answers on buying verified residential and commercial plots in Abakaliki, Ntezi, and Centenary City from Nigeria or the diaspora.
          </p>
        </div>

        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={handleToggleAll}
            className="text-xs font-display font-semibold text-gray-600 hover:text-brand-500 transition cursor-pointer"
          >
            {allExpanded ? 'Collapse Answers' : 'Expand All Answers'}
          </button>
        </div>

        <div className="divide-y divide-gray-200 border-t border-b border-gray-200">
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
                    className="w-full flex items-start justify-between gap-4 text-left font-display font-bold text-base sm:text-lg text-gray-900 hover:text-brand-500 transition cursor-pointer"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="text-xs font-extrabold text-brand-500 tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{faq.question}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-gray-400 font-normal text-xl leading-none shrink-0 mt-0.5 select-none"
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

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-gray-50 rounded-xl p-5 border border-gray-100">
          <p className="text-sm text-gray-600">
            Have a specific question about C of O charting, survey beacons, or diaspora power of attorney?
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="https://wa.me/2349015075960?text=Hello%20Christian%2C%20I%20have%20a%20question%20about%20buying%20verified%20land%20in%20Abakaliki%2C%20Ebonyi%20State."
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-semibold text-xs rounded-lg transition whitespace-nowrap"
            >
              Ask on WhatsApp
            </a>
            {onOpenContact && (
              <button
                type="button"
                onClick={onOpenContact}
                className="px-4 py-2.5 bg-ink hover:bg-gray-800 text-white font-display font-semibold text-xs rounded-lg transition cursor-pointer whitespace-nowrap"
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
