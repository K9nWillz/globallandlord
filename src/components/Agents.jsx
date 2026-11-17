import React, { useState } from 'react'
import { agents } from '../data/listings'

export default function Agents() {
  const [selectedAgent, setSelectedAgent] = useState(null)

  return (
    <section id="agents" className="py-20 bg-slate-50 relative">
      <div className="container-app mx-auto px-4 max-w-7xl">
        {/* Section Header */}
        <div className="section-title mb-12 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 mt-3">
            <span>Meet Our</span> Sales Partners
          </h2>
          <p className="mt-2 text-sm sm:text-base text-gray-600 max-w-xl mx-auto">
            Trusted consultants guiding you through verified, profitable land-banking and luxury properties.
          </p>
        </div>

        {/* Agents Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-1 gap-8 max-w-xl mx-auto">
          {agents.map((agent) => (
            <div 
              key={agent.id} 
              className="group bg-white rounded-2xl p-3 shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col"
            >
              {/* Image Container with Hover Controls */}
              <div className="relative rounded-xl overflow-hidden aspect-[4/5] bg-gray-100">
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/Assets/CEO_image-480.webp 480w, /Assets/CEO_image.webp 715w"
                    sizes="(max-width: 640px) 90vw, 550px"
                  />
                  <img
                    src={agent.img}
                    alt={agent.name}
                    width={715}
                    height={894}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </picture>
                
                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4">
                  
                  {/* Top Right Social Links */}
                  <div className="flex gap-2 justify-end">
                    {/* Facebook */}
                    <a
                      href={agent.facebook || "#"}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${agent.name} on Facebook`}
                      className="h-8 w-8 rounded-full bg-white/95 hover:bg-white text-gray-800 flex items-center justify-center shadow transition-transform hover:scale-110 active:scale-95"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                      </svg>
                    </a>

                    {/* TikTok */}
                    <a
                      href={agent.twitter || "#"}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${agent.name} on TikTok`}
                      className="h-8 w-8 rounded-full bg-white/95 hover:bg-white text-gray-800 flex items-center justify-center shadow transition-transform hover:scale-110 active:scale-95"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                      </svg>
                    </a>

                    {/* LinkedIn */}
                    <a
                      href={agent.linkedin || "#"}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${agent.name} on LinkedIn`}
                      className="h-8 w-8 rounded-full bg-white/95 hover:bg-white text-gray-800 flex items-center justify-center shadow transition-transform hover:scale-110 active:scale-95"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                      </svg>
                    </a>
                  </div>

                  {/* Bottom Right Trigger Button */}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedAgent(agent)}
                      className="px-3.5 py-1.5 bg-white text-gray-900 text-xs font-bold rounded-lg shadow hover:bg-brand-500 hover:text-white transition active:scale-95 cursor-pointer flex items-center gap-1"
                    >
                      <span>View Profile</span>
                      <span>→</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Card Meta */}
              <div className="pt-3 pb-1 text-center">
                <h3 className="font-bold text-gray-900 text-base">{agent.name}</h3>
                <p className="text-xs text-brand-500 font-semibold mt-0.5">{agent.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Comprehensive Bio Profile Modal */}
      {selectedAgent && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs transition-all animate-fadeIn"
          onClick={() => setSelectedAgent(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button 
              type="button"
              aria-label="Close agent profile modal"
              onClick={() => setSelectedAgent(null)}
              className="absolute top-5 right-5 text-gray-600 hover:text-gray-900 h-9 w-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition cursor-pointer"
            >
              ✕
            </button>

            {/* Modal Header / Identity */}
            <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start text-center sm:text-left pb-6 border-b border-gray-100">
              <picture>
                <source
                  type="image/webp"
                  srcSet="/Assets/CEO_image-480.webp 480w, /Assets/CEO_image.webp 715w"
                  sizes="128px"
                />
                <img 
                  src={selectedAgent.img} 
                  alt={selectedAgent.name} 
                  width={128}
                  height={144}
                  className="w-32 h-36 rounded-2xl object-cover shadow-md shrink-0 border border-gray-100"
                />
              </picture>
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                  <span className="text-[11px] uppercase font-bold tracking-wider text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-full">
                    {selectedAgent.nickname || "Global Landlord"}
                  </span>
                  <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    Certified Consultant
                  </span>
                </div>
                <h3 className="text-2xl font-black text-gray-900">{selectedAgent.name}</h3>
                <p className="text-sm font-medium text-gray-600 mt-0.5">{selectedAgent.role}</p>

                {/* Quick Credentials / Badges */}
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-600">
                  <span className="bg-gray-100 px-2.5 py-1 rounded-md">📍 Ebonyi State, Nigeria</span>
                  <span className="bg-gray-100 px-2.5 py-1 rounded-md">🎓 ERA & ARA Alum</span>
                  <span className="bg-gray-100 px-2.5 py-1 rounded-md">🎙️ "Let's Talk Real Estate" Host</span>
                </div>
              </div>
            </div>

            {/* Profile Content Breakdown */}
            <div className="mt-6 space-y-4 text-sm text-gray-600 leading-relaxed">
              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-1">Professional Background</h4>
                <p>
                  {selectedAgent.bio || (
                    <>
                      <strong>{selectedAgent.name}</strong>, known as the <em>Global Landlord</em>, is a certified Real Estate Consultant and Marketer with over half a decade of distinguished experience across Nigeria. A graduate of both Empowered Realtors Academy and Abode Realtors Academy, he has built an undeniable reputation for transparent and high-yield property acquisitions.
                    </>
                  )}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-1">Leadership & Proven Track Record</h4>
                <p>
                  Former Team Lead of Property Management at Success City Realty and multi-time Best Sales Partner across various states. Christian has trained over 100 successful realtors and hosts the weekly show <em>Let’s Talk Real Estate</em> streaming every Friday on YouTube.
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-1">Core Mission</h4>
                <p>
                  Specializing in land-banking and luxury estate developments in Ebonyi State, empowering young Africans (ages 20–45), students, and diaspora investors to acquire verified real estate assets and build generational wealth.
                </p>
              </div>
            </div>

            {/* Footer Action Links */}
            <div className="mt-8 pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex gap-2">
                {agentSocials(selectedAgent)}
              </div>
              <div className="flex w-full sm:w-auto gap-2">
                <button 
                  type="button"
                  onClick={() => setSelectedAgent(null)}
                  className="w-1/2 sm:w-auto px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 transition"
                >
                  Close
                </button>
                <a 
                  href={`mailto:${selectedAgent.email || 'globallandlord@gmail.com'}`}
                  className="w-1/2 sm:w-auto px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md text-center transition active:scale-95"
                >
                  Book Consultation
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function agentSocials(agent) {
  return (
    <div className="flex gap-2">
      {agent.facebook && (
        <a href={agent.facebook} target="_blank" rel="noreferrer" aria-label={`${agent.name} Facebook profile`} className="text-gray-600 hover:text-blue-600 transition">
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
        </a>
      )}
      {agent.twitter && (
        <a href={agent.twitter} target="_blank" rel="noreferrer" aria-label={`${agent.name} TikTok profile`} className="text-gray-600 hover:text-black transition">
          <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"/></svg>
        </a>
      )}
      {agent.linkedin && (
        <a href={agent.linkedin} target="_blank" rel="noreferrer" aria-label={`${agent.name} LinkedIn profile`} className="text-gray-600 hover:text-blue-700 transition">
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
        </a>
      )}
    </div>
  )
}
