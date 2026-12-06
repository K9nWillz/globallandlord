import React from 'react'

export default function Hero({ onOpenAllLands, onOpenContact, onTrackAction }) {
  const handleExploreClick = (e) => {
    if (onOpenAllLands) {
      e.preventDefault()
      onOpenAllLands()
    }
  }

  return (
    <section
      id="home"
      aria-label="GlobalLandlord Hero"
      className="relative flex flex-col justify-end items-center min-h-[640px] sm:min-h-[700px] lg:h-[100svh] lg:min-h-[760px] lg:max-h-[940px] bg-sand-100 overflow-hidden"
    >
      <picture>
        <source
          type="image/webp"
          srcSet="/Assets/hero-estate-768.webp 768w, /Assets/hero-estate.webp 1376w"
          sizes="100vw"
        />
        <img
          src="/assets/aistudio/1796534331338_572e7bea.jpg"
          alt="Aerial sunset view of surveyed plots, concrete estate roads, and developing villas at GlobalLandlord"
          width={1376}
          height={768}
          loading="eager"
          decoding="sync"
          fetchpriority="high"
          className="absolute inset-0 w-full h-full object-cover object-[52%_center] sm:object-center"
        />
      </picture>

      {/* Subtle top-left corner tint so stacked white wordmark stays crisp against bright morning mist */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_38%_22%_at_12%_7%,rgba(18,22,16,0.36)_0%,rgba(18,22,16,0)_100%)]"
      />

      {/* Atmospheric contrast scrim concentrated behind lower-center headline and subtitle while letting palm glow show through glass CTA */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_86%_56%_at_50%_72%,rgba(14,17,12,0.68)_0%,rgba(14,17,12,0.30)_54%,rgba(14,17,12,0)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1/2 sm:h-2/5 bg-gradient-to-t from-[#121510]/58 via-[#121510]/24 to-transparent"
      />

      <div className="container-app w-full relative z-10 pb-14 sm:pb-16 lg:pb-20 pt-28 flex flex-col items-center text-center">
        <h1 className="font-display font-medium text-white tracking-[-0.015em] leading-[1.06] text-[42px] sm:text-[58px] lg:text-[70px] [text-shadow:0_2px_24px_rgba(0,0,0,0.48)] max-w-3xl text-balance">
          Own Land.
          <br />
          Build Your Future.
        </h1>

        <p className="mt-3.5 sm:mt-4 text-[#F6F5F0] text-[15px] sm:text-[18px] font-normal tracking-[0.005em] [text-shadow:0_2px_14px_rgba(0,0,0,0.68)] max-w-xl">
          Surveyed plots and properties ready for development.
        </p>

        <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 w-full sm:w-auto">
          <a
            href="/lands/"
            onClick={handleExploreClick}
            className="w-full max-w-[240px] sm:w-auto inline-flex items-center justify-center rounded-full bg-[#ECEAE0] hover:bg-white text-ink font-body font-medium text-sm sm:text-[15px] px-7 py-3.5 shadow-[0_6px_24px_rgba(0,0,0,0.25)] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore Properties
          </a>

          <button
            type="button"
            onClick={() => {
              onTrackAction?.('book_walk_click')
              onOpenContact?.()
            }}
            className="w-full max-w-[240px] sm:w-auto inline-flex items-center justify-center rounded-full bg-[rgba(32,36,28,0.38)] hover:bg-[rgba(24,28,20,0.56)] backdrop-blur-md backdrop-saturate-150 border border-white/35 text-[#F6F5F0] font-body font-medium text-sm sm:text-[15px] px-7 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_24px_rgba(0,0,0,0.22)] [text-shadow:0_1px_4px_rgba(0,0,0,0.35)] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book a Site Walk
          </button>
        </div>
      </div>
    </section>
  )
}
