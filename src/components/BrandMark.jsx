import React from 'react'

export default function BrandMark({ light = true, compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3 select-none">
      <picture className="shrink-0 flex items-center justify-center">
        <source
          type="image/webp"
          srcSet="/Assets/logo-mark-96.webp 96w, /Assets/logo-mark-192.webp 192w"
          sizes={compact ? '36px' : '(max-width: 640px) 40px, 48px'}
        />
        <img
          src="/Assets/logo-mark-192.png"
          alt=""
          aria-hidden="true"
          width={192}
          height={192}
          loading="eager"
          decoding="async"
          className={`${
            compact ? 'w-9 h-9' : 'w-10 h-10 sm:w-12 sm:h-12'
          } shrink-0 object-contain ${
            light
              ? 'drop-shadow-[0_2px_8px_rgba(14,17,12,0.34)]'
              : 'drop-shadow-[0_1px_2px_rgba(14,17,12,0.12)]'
          }`}
        />
      </picture>

      <span className="flex flex-col leading-[1.06] tracking-[0.045em] uppercase">
        <span
          className={`${compact ? 'text-[12px] sm:text-[13px]' : 'text-[13px] sm:text-[15px] md:text-[16px]'} font-normal ${
            light ? 'text-white [text-shadow:0_1px_10px_rgba(14,17,12,0.52)]' : 'text-ink'
          }`}
        >
          Global
        </span>
        <span
          className={`${compact ? 'text-[12px] sm:text-[13px]' : 'text-[13px] sm:text-[15px] md:text-[16px]'} font-bold ${
            light ? 'text-white [text-shadow:0_1px_10px_rgba(14,17,12,0.52)]' : 'text-ink'
          }`}
        >
          Landlord
        </span>
      </span>
    </span>
  )
}
