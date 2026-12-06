import React, { useState, useMemo, useEffect } from 'react'
import { properties } from '../data/listings'
import PropertyCard from './PropertyCard'
import LandBuyerGuide from './LandBuyerGuide'
import SeoFaqSection from './SeoFaqSection'
import Footer from './Footer'
import BrandMark from './BrandMark'

const filterStates = [
  { id: 'all', label: 'All States' },
  { id: 'Ebonyi', label: 'Ebonyi' },
  { id: 'Enugu', label: 'Enugu' },
  { id: 'Abuja', label: 'Abuja' },
  { id: 'Abia', label: 'Abia' },
  { id: 'Anambra', label: 'Anambra' },
]

export default function AllLandsPage({
  onGoHome,
  onSelectProperty,
  favorites = new Set(),
  onToggleFavorite,
  onShare,
  onOpenContact,
  onOpenTerms,
  onOpenPrivacy,
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedState, setSelectedState] = useState('all')
  const [selectedPriceRange, setSelectedPriceRange] = useState('all')
  const [sortBy, setSortBy] = useState('featured')
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false)
  const [selectedTag, setSelectedTag] = useState('all')

  // Support ?q= query string from SearchAction schema or shared URLs
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search) {
      const params = new URLSearchParams(window.location.search)
      const q = params.get('q')
      if (q) {
        setSearchTerm(q)
      }
    }
  }, [])

  // Filter and sort properties
  const filteredProperties = useMemo(() => {
    return properties
      .filter((item) => {
        // Search term
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase()
          const inTitle = item.title?.toLowerCase().includes(q)
          const inAddress = item.address?.toLowerCase().includes(q)
          const inDesc = item.description?.toLowerCase().includes(q)
          const inLandmarks = item.landmarks?.some((lm) => lm.toLowerCase().includes(q))
          const inFeatures = item.features?.some((f) => f.toLowerCase().includes(q))
          if (!inTitle && !inAddress && !inDesc && !inLandmarks && !inFeatures) {
            return false
          }
        }

        // State filter
        if (selectedState !== 'all' && item.state !== selectedState) {
          return false
        }

        // Tag filter
        if (selectedTag !== 'all' && item.tag !== selectedTag) {
          return false
        }

        // Favorites filter
        if (showOnlyFavorites && !favorites.has(item.id)) {
          return false
        }

        // Price range filter
        if (selectedPriceRange !== 'all') {
          const numPrice = item.numericPrice || 0
          if (selectedPriceRange === 'under10m' && numPrice > 10000000) return false
          if (selectedPriceRange === '10m-30m' && (numPrice < 10000000 || numPrice > 30000000)) return false
          if (selectedPriceRange === '30m-60m' && (numPrice < 30000000 || numPrice > 60000000)) return false
          if (selectedPriceRange === 'above60m' && numPrice < 60000000) return false
        }

        return true
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') {
          return (a.numericPrice || 0) - (b.numericPrice || 0)
        }
        if (sortBy === 'price-desc') {
          return (b.numericPrice || 0) - (a.numericPrice || 0)
        }
        if (sortBy === 'plots-desc') {
          return (b.plots || 0) - (a.plots || 0)
        }
        if (sortBy === 'title-asc') {
          return a.title.localeCompare(b.title)
        }
        // Default: featured first, then lower id
        if (a.featured && !b.featured) return -1
        if (!a.featured && b.featured) return 1
        return a.id - b.id
      })
  }, [searchTerm, selectedState, selectedPriceRange, sortBy, showOnlyFavorites, selectedTag, favorites])

  const handleResetFilters = () => {
    setSearchTerm('')
    setSelectedState('all')
    setSelectedPriceRange('all')
    setSortBy('featured')
    setShowOnlyFavorites(false)
    setSelectedTag('all')
  }

  const hasActiveFilters = 
    searchTerm.trim() !== '' || 
    selectedState !== 'all' || 
    selectedPriceRange !== 'all' || 
    sortBy !== 'featured' || 
    showOnlyFavorites ||
    selectedTag !== 'all'

  const isUpcomingState = selectedState !== 'all' && selectedState !== 'Ebonyi'

  return (
    <div className="min-h-screen bg-sand-50 flex flex-col justify-between">
      {/* Top Header / Sticky Nav */}
      <header className="sticky top-0 z-30 bg-sand-50/95 backdrop-blur-md border-b border-sand-200 shadow-xs">
        <div className="container-app h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                onGoHome()
              }}
              aria-label="Back to home page"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-ink hover:text-brand-500 bg-sand-100 hover:bg-sand-200 px-4 py-2 rounded-full transition cursor-pointer"
            >
              <span>←</span>
              <span>Back to Home</span>
            </a>

            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                onGoHome()
              }}
              aria-label="GlobalLandlord Home"
              className="hidden sm:inline-block cursor-pointer"
            >
              <BrandMark light={false} compact />
            </a>

            <nav aria-label="Catalog Navigation" className="hidden md:flex items-center gap-5 text-xs font-medium text-ink-700 ml-2">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  onGoHome()
                }}
                className="hover:text-brand-500 transition whitespace-nowrap"
              >
                Home
              </a>
              <a
                href="/lands/"
                className="text-brand-600 font-semibold whitespace-nowrap"
              >
                All Lands
              </a>
              <a
                href="/terms/"
                onClick={(e) => {
                  e.preventDefault()
                  onOpenTerms?.()
                }}
                className="hover:text-brand-500 transition whitespace-nowrap"
              >
                Terms
              </a>
              <a
                href="/privacy/"
                onClick={(e) => {
                  e.preventDefault()
                  onOpenPrivacy?.()
                }}
                className="hover:text-brand-500 transition whitespace-nowrap"
              >
                Privacy
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setShowOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-full text-xs font-semibold transition cursor-pointer border ${
                showOnlyFavorites
                  ? 'bg-brand-50 border-brand-300 text-brand-600'
                  : 'bg-white border-sand-200 text-ink-700 hover:bg-sand-100'
              }`}
            >
              <svg
                className={`h-4 w-4 ${showOnlyFavorites ? 'fill-brand-500 text-brand-500' : 'text-ink-500'}`}
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M9.653 16.915l-.005-.003-.019-.01a20.759 20.759 0 01-1.162-.682 22.045 22.045 0 01-2.582-1.9C4.045 12.733 2 10.352 2 7.5 2 5.015 4.015 3 6.5 3c1.298 0 2.494.634 3.5 1.9C11.006 3.634 12.202 3 13.5 3 15.985 3 18 5.015 18 7.5c0 2.852-2.044 5.233-3.885 6.82a22.049 22.049 0 01-3.744 2.582l-.019.01-.005.003h-.001a.752.752 0 01-.69.001l-.002-.001z" />
              </svg>
              <span>Saved ({favorites.size})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner for All Lands */}
      <section className="bg-ink text-white py-12 md:py-16 relative overflow-hidden">
        <div className="container-app relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-white">
                All Land <span className="text-gold-400">Listings</span>
              </h1>
              <p className="mt-3 text-sand-100 text-sm md:text-base max-w-3xl leading-relaxed">
                GlobalLandlord currently lists {properties.length} verified land estates across Abakaliki and Ntezi in Ebonyi State, priced from ₦2,500,000 to ₦110,000,000. Every portfolio includes verifiable survey coordinates, Certificate of Occupancy (C of O) or Registered Layout approval, and instant physical beacon allocation.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="bg-white/10 px-4 py-2 rounded-full text-xs font-semibold border border-white/15 tabular-nums">
                {properties.length} Verified Plots Available
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Filter & Listing Section */}
      <main className="container-app py-8 flex-1">
        {/* Filter Controls Bar */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-sand-200 mb-8 space-y-4">
          {/* Row 1: Search & Sort */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="md:col-span-6 relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by estate name, street, corridor, or landmarks..."
                aria-label="Search land listings"
                className="w-full bg-sand-50 border border-sand-200 rounded-xl pl-10 pr-10 py-2.5 text-sm text-ink placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition"
              />
              <svg
                className="w-4 h-4 text-ink-500 absolute left-3.5 top-3.5"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                  clipRule="evenodd"
                />
              </svg>
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-3 text-ink-700 hover:text-ink text-xs bg-sand-200 rounded-full h-5 w-5 flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Sort Select */}
            <div className="md:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort properties"
                className="w-full bg-sand-50 border border-sand-200 rounded-xl px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
              >
                <option value="featured">Sort: Featured First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="plots-desc">Plots: Most Plots</option>
                <option value="title-asc">Name: A to Z</option>
              </select>
            </div>

            {/* Price Range Select */}
            <div className="md:col-span-3">
              <select
                value={selectedPriceRange}
                onChange={(e) => setSelectedPriceRange(e.target.value)}
                aria-label="Filter by price range"
                className="w-full bg-sand-50 border border-sand-200 rounded-xl px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
              >
                <option value="all">Price: All Ranges</option>
                <option value="under10m">Under ₦10,000,000</option>
                <option value="10m-30m">₦10,000,000 - ₦30,000,000</option>
                <option value="above60m">Above ₦60,000,000</option>
              </select>
            </div>
          </div>

          {/* Row 2: State Filter Pills */}
          <div className="pt-2 border-t border-sand-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="text-xs font-bold text-ink-600 uppercase tracking-wider mr-1">
                State:
              </span>
              {filterStates.map((st) => {
                const count = st.id === 'all' 
                  ? properties.length 
                  : properties.filter((p) => p.state === st.id).length
                const isSelected = selectedState === st.id

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedState(st.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-brand-500 text-white shadow-xs'
                        : 'bg-sand-100 hover:bg-sand-200 text-ink-700'
                    }`}
                  >
                    <span>{st.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isSelected 
                          ? 'bg-white/20 text-white' 
                          : count > 0 
                            ? 'bg-sand-200 text-ink-700 font-bold' 
                            : 'bg-gold-50 text-gold-700'
                      }`}
                    >
                      {count > 0 ? count : 'Soon'}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Quick Action: View All / Reset */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline cursor-pointer flex items-center gap-1"
              >
                <span>✕</span>
                <span>Reset All Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm font-semibold text-ink-600">
            Showing <span className="text-brand-500 font-bold tabular-nums">{filteredProperties.length}</span> of{' '}
            <span className="text-ink font-bold tabular-nums">{properties.length}</span> land portfolios
          </p>

          {hasActiveFilters && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs text-ink-700 hover:text-ink px-3 py-1 bg-sand-200 hover:bg-sand-300 rounded-full transition cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>

        {/* Property Grid or Specialized State/Empty View */}
        {filteredProperties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                onSelect={onSelectProperty}
                isFavorite={favorites.has(property.id)}
                onToggleFavorite={onToggleFavorite}
                onShare={onShare}
              />
            ))}
          </div>
        ) : isUpcomingState ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-sand-200 shadow-sm max-w-lg mx-auto my-12">
            <div className="h-16 w-16 bg-gold-50 text-gold-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl border border-gold-200">
              📍
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-gold-700 bg-gold-50 px-3 py-1 rounded-md border border-gold-200 inline-block mb-3">
              Coming Soon to {selectedState}
            </span>
            <h3 className="font-display font-bold text-xl text-ink mb-2">
              No lands currently listed in {selectedState}
            </h3>
            <p className="text-sm text-ink-600 mb-6 leading-relaxed">
              We are currently conducting due diligence and boundary layout surveys in {selectedState}. Verified estate portfolios will be added here soon. Contact our consultant for early access or upcoming allocations.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedState('Ebonyi')}
                className="w-full sm:w-auto px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-body font-semibold text-xs rounded-full shadow-md transition cursor-pointer"
              >
                View Available Ebonyi Lands ({properties.length})
              </button>
              <button
                type="button"
                onClick={onOpenContact}
                className="w-full sm:w-auto px-5 py-2.5 border border-sand-300 text-ink hover:bg-sand-100 font-body font-semibold text-xs rounded-full transition cursor-pointer"
              >
                Inquire / Pre-register
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border border-sand-200 shadow-sm max-w-lg mx-auto my-12">
            <div className="h-16 w-16 bg-brand-50 text-brand-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
              🔍
            </div>
            <h3 className="font-display font-bold text-xl text-ink mb-2">
              No matching properties found
            </h3>
            <p className="text-sm text-ink-600 mb-6 leading-relaxed">
              We couldn't find any land listings that match your current filter criteria. Try adjusting your search keyword or price range.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-body font-semibold text-xs rounded-full shadow-md transition cursor-pointer"
            >
              Reset Filters &amp; View All
            </button>
          </div>
        )}
      </main>

      {/* Buyer Guide & FAQs on Catalog Page for Search Visitors */}
      <LandBuyerGuide onOpenContact={onOpenContact} />
      <SeoFaqSection onOpenContact={onOpenContact} />

      {/* Footer */}
      <Footer
        onOpenContact={onOpenContact}
        onOpenTerms={onOpenTerms}
        onOpenPrivacy={onOpenPrivacy}
        onOpenAllLands={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onGoHome={onGoHome}
      />
    </div>
  )
}
