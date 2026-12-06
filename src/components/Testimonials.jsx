import { useState } from 'react'
import { testimonials } from '../data/listings'

function getInitials(name = '') {
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export default function Testimonials() {
  const [index, setIndex] = useState(0)

  const next = () => setIndex((i) => (i + 1) % testimonials.length)
  const prev = () => setIndex((i) => (i - 1 + testimonials.length) % testimonials.length)
  const t = testimonials[index]

  return (
    <section className="py-20 bg-sand-50 border-t border-sand-200" aria-labelledby="testimonials-heading">
      <div className="container-app">
        <div className="section-title">
          <h2 id="testimonials-heading">
            <span>Client</span> Testimonials
          </h2>
          <p>Verified reviews from domestic and diaspora land investors across Ebonyi State.</p>
        </div>

        <div className="max-w-2xl mx-auto text-center">
          <blockquote className="text-lg text-ink-600 italic leading-relaxed">
            &ldquo;{t.quote}&rdquo;
          </blockquote>
          <div className="mt-6 flex flex-col items-center gap-2">
            <div
              aria-hidden="true"
              className="h-14 w-14 rounded-full bg-ink text-white font-body font-bold text-base flex items-center justify-center shadow-sm"
            >
              {getInitials(t.name)}
            </div>
            <h3 className="font-body font-bold text-base text-ink">{t.name}</h3>
            <p className="text-sm text-ink-500">{t.city}</p>
          </div>

          <div className="flex justify-center gap-3 mt-8">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous testimonial"
              className="h-10 w-10 rounded-full border border-sand-300 bg-white text-ink flex items-center justify-center hover:bg-ink hover:text-white transition cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next testimonial"
              className="h-10 w-10 rounded-full border border-sand-300 bg-white text-ink flex items-center justify-center hover:bg-ink hover:text-white transition cursor-pointer"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
