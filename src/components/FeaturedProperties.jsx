import React from 'react'
import { properties } from '../data/listings'
import PropertyCard from './PropertyCard'

export default function FeaturedProperties({ 
  onSelectProperty, 
  onViewAllLands,
  favorites = new Set(),
  onToggleFavorite,
  onShare 
}) {
  // Show primary properties on the homepage exactly as in the original layout
  const homeProperties = properties.slice(0, 5)

  const handleViewMoreClick = (e) => {
    if (onViewAllLands) {
      e.preventDefault()
      onViewAllLands()
    }
  }

  return (
    <section id="listings" aria-labelledby="featured-properties-heading" className="py-20 bg-sand-50 scroll-mt-24">
      <div className="container-app">
        <div className="section-title">
          <h2 id="featured-properties-heading">
            <span>Featured</span> Properties
          </h2>
          <p>Verified C of O and Registered Survey land estates in Abakaliki and Ebonyi State.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {homeProperties.map((property, index) => (
            <PropertyCard 
              key={property.id} 
              property={property}
              onSelect={onSelectProperty}
              isFavorite={favorites.has(property.id)}
              onToggleFavorite={onToggleFavorite}
              onShare={onShare}
              priority={index < 2}
            />
          ))}
        </div>

        <div className="text-center mt-12">
          <a
            href="/lands/"
            onClick={handleViewMoreClick}
            className="btn-brand !bg-transparent !text-ink !border !border-ink hover:!bg-ink hover:!text-white transition cursor-pointer shadow-xs active:scale-95"
          >
            View More
          </a>
        </div>
      </div>
    </section>
  )
}
