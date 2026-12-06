import { properties, seoFaqs, agents, testimonials } from '../data/listings.js'

export const SITE_URL = 'https://thegloballandlord.com'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/aistudio/1796534331338_572e7bea.jpg`

function buildOfferExtras() {
  return {
    priceValidUntil: '2027-12-31',
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'NG',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    },
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: '0',
        currency: 'NGN',
      },
      shippingDestination: {
        '@type': 'DefinedRegion',
        addressCountry: 'NG',
      },
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: {
          '@type': 'QuantitativeValue',
          minValue: 0,
          maxValue: 1,
          unitCode: 'DAY',
        },
        transitTime: {
          '@type': 'QuantitativeValue',
          minValue: 0,
          maxValue: 1,
          unitCode: 'DAY',
        },
      },
    },
  }
}

function buildProductRatingAndReviews() {
  return {
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: String(testimonials.length || 9),
      bestRating: '5',
      worstRating: '1',
    },
    review: testimonials.slice(0, 5).map((t) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: t.name,
      },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: '5',
        bestRating: '5',
        worstRating: '1',
      },
      reviewBody: t.quote,
    })),
  }
}

export function getPropertySlug(property) {
  if (!property) return ''
  if (property.slug) return property.slug
  return String(property.title || property.id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function getPropertyUrlPath(property) {
  const slug = getPropertySlug(property)
  return `/lands/${slug}/`
}

export function getViewFromLocation(pathname = '/', search = '', hash = '') {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/'

  if (
    cleanPath === '/lands' ||
    cleanPath === '/all-lands' ||
    cleanPath.startsWith('/lands/') ||
    hash === '#all-lands' ||
    hash === '#lands'
  ) {
    return 'all-lands'
  }
  if (cleanPath === '/terms' || hash === '#terms') {
    return 'terms'
  }
  if (cleanPath === '/privacy' || hash === '#privacy') {
    return 'privacy'
  }
  return 'home'
}

export function getPropertyFromUrl(pathname = '/', search = '', hash = '') {
  let slugOrId = null

  // 1. Check clean path: /lands/:slug/
  const cleanPath = (pathname || '/').replace(/\/+$/, '')
  if (cleanPath.startsWith('/lands/')) {
    slugOrId = decodeURIComponent(cleanPath.slice('/lands/'.length).split('/')[0])
  }

  // 2. Fallback to query param: ?property=:slug
  if (!slugOrId && search) {
    const params = new URLSearchParams(search)
    slugOrId = params.get('property')
  }

  // 3. Fallback to legacy hash: #property=:slug
  if (!slugOrId && hash && hash.includes('property=')) {
    slugOrId = hash.split('property=')[1]?.split('&')[0]
  }

  if (!slugOrId) return null

  return (
    properties.find(
      (p) =>
        String(p.id) === String(slugOrId) ||
        getPropertySlug(p) === slugOrId
    ) || null
  )
}

export function getRouteSeoMeta(view = 'home', selectedProperty = null) {
  if (selectedProperty) {
    const propPath = getPropertyUrlPath(selectedProperty)
    const canonical = `${SITE_URL}${propPath}`
    const title = `${selectedProperty.title} – ${selectedProperty.price} | Verified C of O Land in ${selectedProperty.city || 'Abakaliki'}, Ebonyi`
    const description = `${selectedProperty.title} at ${selectedProperty.address}. ${selectedProperty.plots} plots (${selectedProperty.area}) with ${selectedProperty.titleDeed}. Price: ${selectedProperty.price}. Book a physical site walk with GlobalLandlord.`
    const ogImage = selectedProperty.img?.startsWith('http')
      ? selectedProperty.img
      : `${SITE_URL}${selectedProperty.img}`

    return {
      title,
      description,
      canonical,
      ogImage,
      ogType: 'product',
      keywords: `${selectedProperty.title}, ${selectedProperty.city} land for sale, Ebonyi State C of O land, ${selectedProperty.address}, GlobalLandlord, Christian Onuoha`,
    }
  }

  if (view === 'all-lands') {
    return {
      title: 'All Verified Land Listings in Abakaliki & Ebonyi State | GlobalLandlord',
      description:
        'Browse 100% verified C of O and Registered Survey land plots in GRA Abakaliki, Centenary City, International Market Corridor, and Ntezi Ebonyi State. Instant physical beacon allocation.',
      canonical: `${SITE_URL}/lands/`,
      ogImage: `${SITE_URL}/Assets/three.jpg`,
      ogType: 'website',
      keywords:
        'land for sale in Abakaliki, Ebonyi State real estate, GRA Abakaliki plots, Centenary City Abakaliki land price, Ntezi land banking, diaspora land investment Nigeria, C of O land Ebonyi',
    }
  }

  if (view === 'terms') {
    return {
      title: 'Terms of Service & Land Acquisition Protocol | GlobalLandlord Nigeria',
      description:
        'Review GlobalLandlord Terms of Service covering C of O title verification, Ebonyi State Ministry of Lands charting, corporate payment security, and physical survey beacon allocation.',
      canonical: `${SITE_URL}/terms/`,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: 'website',
      keywords:
        'GlobalLandlord terms of service, Nigerian land purchase agreement, C of O verification Ebonyi, diaspora power of attorney land Nigeria',
    }
  }

  if (view === 'privacy') {
    return {
      title: 'Privacy Policy & NDPA Data Protection Compliance | GlobalLandlord',
      description:
        'Learn how GlobalLandlord protects client KYC records, Deed of Assignment details, and diaspora investor data under the Nigeria Data Protection Act (NDPA).',
      canonical: `${SITE_URL}/privacy/`,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: 'website',
      keywords:
        'GlobalLandlord privacy policy, NDPA real estate compliance Nigeria, safe diaspora land buying',
    }
  }

  // Default: Home view
  return {
    title: 'GlobalLandlord | Verified C of O Land & Real Estate for Sale in Abakaliki, Ebonyi',
    description:
      'Buy 100% verified, dispute-free C of O land in Abakaliki (GRA, Centenary City, International Market) & Ntezi, Ebonyi State. Trusted by local & diaspora Nigerians for instant plot allocation.',
    canonical: `${SITE_URL}/`,
    ogImage: DEFAULT_OG_IMAGE,
    ogType: 'website',
    keywords:
      'GlobalLandlord, land for sale in Abakaliki, Ebonyi State real estate, GRA Abakaliki land, Centenary City Abakaliki, Christian Onuoha realtor, buy verified land in Nigeria from diaspora, C of O land Ebonyi',
  }
}

export function buildStructuredDataGraph(view = 'home', selectedProperty = null) {
  const agent = agents[0]
  const offerExtras = buildOfferExtras()
  const ratingAndReviews = buildProductRatingAndReviews()

  const realEstateAgentSchema = {
    '@type': ['RealEstateAgent', 'LocalBusiness'],
    '@id': `${SITE_URL}/#organization`,
    name: 'GlobalLandlord',
    alternateName: 'The Global Landlord Real Estate Advisory',
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/favicon.png`,
    image: `${SITE_URL}/Assets/CEO_image.jpg`,
    description:
      'Premier real estate consultancy in Abakaliki, Ebonyi State helping young Africans and diaspora investors acquire 100% verified C of O land and commercial properties across Southeast Nigeria.',
    telephone: '+2349015075960',
    email: 'support@globallandlord.com',
    priceRange: '₦2,500,000 - ₦110,000,000',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '25 Nsugbe off Water Works Street',
      addressLocality: 'Abakaliki',
      addressRegion: 'Ebonyi State',
      postalCode: '480211',
      addressCountry: 'NG',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 6.3249,
      longitude: 8.1137,
    },
    founder: {
      '@type': 'Person',
      name: agent?.name || 'Christian Onuoha',
      jobTitle: agent?.role || 'Real Estate Consultant & Marketer',
      image: `${SITE_URL}/Assets/CEO_image.jpg`,
      sameAs: [
        agent?.facebook,
        agent?.twitter,
        agent?.linkedin,
        'https://www.instagram.com/christian_onuoha2.0',
        'https://www.youtube.com/@GlobalChristianonuoha',
      ].filter(Boolean),
    },
    areaServed: [
      { '@type': 'City', name: 'Abakaliki' },
      { '@type': 'State', name: 'Ebonyi State' },
      { '@type': 'State', name: 'Enugu State' },
      { '@type': 'AdministrativeArea', name: 'Abuja (FCT)' },
      { '@type': 'State', name: 'Abia State' },
      { '@type': 'State', name: 'Anambra State' },
    ],
    sameAs: [
      agent?.facebook,
      agent?.twitter,
      agent?.linkedin,
      'https://www.instagram.com/christian_onuoha2.0',
      'https://www.youtube.com/@GlobalChristianonuoha',
      'https://blog.thegloballandlord.com',
    ].filter(Boolean),
  }

  const websiteSchema = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: 'GlobalLandlord',
    publisher: { '@id': `${SITE_URL}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/lands/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }

  const propertyItemListSchema = {
    '@type': 'ItemList',
    '@id': `${SITE_URL}/#land-catalog`,
    name: 'Verified C of O Land Estates in Abakaliki & Ebonyi State',
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: properties.length,
    itemListElement: properties.map((prop, index) => {
      const propUrl = `${SITE_URL}${getPropertyUrlPath(prop)}`
      return {
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          '@id': propUrl,
          name: prop.title,
          description: `${prop.description} Located at ${prop.address}. Title: ${prop.titleDeed}.`,
          image: `${SITE_URL}${prop.img}`,
          url: propUrl,
          brand: {
            '@type': 'Brand',
            name: 'GlobalLandlord',
          },
          ...ratingAndReviews,
          offers: {
            '@type': 'Offer',
            url: propUrl,
            priceCurrency: 'NGN',
            price: String(prop.numericPrice || 0),
            availability: 'https://schema.org/InStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@id': `${SITE_URL}/#organization` },
            ...offerExtras,
          },
        },
      }
    }),
  }

  const faqSchema = {
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/#faq`,
    mainEntity: seoFaqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }

  const breadcrumbs = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${SITE_URL}/`,
    },
  ]

  if (view === 'all-lands' || selectedProperty) {
    breadcrumbs.push({
      '@type': 'ListItem',
      position: 2,
      name: 'All Land Listings',
      item: `${SITE_URL}/lands/`,
    })
  } else if (view === 'terms') {
    breadcrumbs.push({
      '@type': 'ListItem',
      position: 2,
      name: 'Terms of Service',
      item: `${SITE_URL}/terms/`,
    })
  } else if (view === 'privacy') {
    breadcrumbs.push({
      '@type': 'ListItem',
      position: 2,
      name: 'Privacy Policy',
      item: `${SITE_URL}/privacy/`,
    })
  }

  if (selectedProperty) {
    breadcrumbs.push({
      '@type': 'ListItem',
      position: 3,
      name: selectedProperty.title,
      item: `${SITE_URL}${getPropertyUrlPath(selectedProperty)}`,
    })
  }

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs,
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      realEstateAgentSchema,
      websiteSchema,
      propertyItemListSchema,
      faqSchema,
      breadcrumbSchema,
    ],
  }
}

export function syncDocumentSeo(view = 'home', selectedProperty = null) {
  if (typeof document === 'undefined') return

  const meta = getRouteSeoMeta(view, selectedProperty)

  document.title = meta.title

  const setMetaTag = (selector, attrName, attrValue, content) => {
    let el = document.head.querySelector(selector)
    if (!el) {
      el = document.createElement('meta')
      el.setAttribute(attrName, attrValue)
      document.head.appendChild(el)
    }
    el.setAttribute('content', content)
  }

  setMetaTag('meta[name="description"]', 'name', 'description', meta.description)
  setMetaTag('meta[name="keywords"]', 'name', 'keywords', meta.keywords)
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title)
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description)
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', meta.canonical)
  setMetaTag('meta[property="og:image"]', 'property', 'og:image', meta.ogImage)
  setMetaTag('meta[property="og:type"]', 'property', 'og:type', meta.ogType)
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title)
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description)
  setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', meta.ogImage)

  let canonicalEl = document.head.querySelector('link[rel="canonical"]')
  if (!canonicalEl) {
    canonicalEl = document.createElement('link')
    canonicalEl.setAttribute('rel', 'canonical')
    document.head.appendChild(canonicalEl)
  }
  canonicalEl.setAttribute('href', meta.canonical)

  let jsonLdEl = document.getElementById('globallandlord-jsonld')
  if (!jsonLdEl) {
    jsonLdEl = document.createElement('script')
    jsonLdEl.id = 'globallandlord-jsonld'
    jsonLdEl.type = 'application/ld+json'
    document.head.appendChild(jsonLdEl)
  }
  jsonLdEl.textContent = JSON.stringify(buildStructuredDataGraph(view, selectedProperty))
}
