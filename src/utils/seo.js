import { properties, seoFaqs, agents, testimonials } from '../data/listings.js'

export const SITE_URL = 'https://thegloballandlord.com'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/Assets/og-logo.jpg`

export const PUBLIC_ROUTES = [
  '/',
  '/lands/',
  '/terms/',
  '/privacy/',
  ...properties.map((p) => `/lands/${p.slug}/`),
]

function fitText(text = '', maxLen = 60) {
  const clean = String(text).replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLen) return clean
  const sliced = clean.slice(0, maxLen - 1)
  const lastSpace = sliced.lastIndexOf(' ')
  return `${(lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced).trim()}…`
}

function buildPropertyTitle(property) {
  const shortTitle = property.title
    .replace('(Phase 1)', 'Ph 1')
    .replace('(Phase 2)', 'Ph 2')
    .replace('Property', 'Land')
  const city = property.city || 'Abakaliki'
  const candidate = `${shortTitle}, ${city} C of O Land | GlobalLandlord`
  if (candidate.length >= 50 && candidate.length <= 60) return candidate

  const compact = `${shortTitle} ${city} Land | GlobalLandlord`
  if (compact.length >= 50 && compact.length <= 60) return compact

  const expanded = `Verified ${shortTitle} Land in ${city} | GlobalLandlord`
  if (expanded.length >= 50 && expanded.length <= 60) return expanded

  if (expanded.length < 50) {
    return fitText(`Verified C of O ${shortTitle} Land, ${city} | GlobalLandlord`, 60)
  }
  return fitText(candidate, 60)
}

function buildPropertyDescription(property) {
  const base = `Buy ${property.title} at ${property.address}. ${property.plots} plots (${property.area}), ${property.price}, verified C of O. Book an Abakaliki site walk.`
  if (base.length >= 120 && base.length <= 155) return base
  if (base.length < 120) {
    return fitText(
      `${base} Instant physical beacon allocation via GlobalLandlord.`,
      155
    )
  }
  const shorter = `${property.title} at ${property.address}. ${property.plots} plots, ${property.price} with C of O. Book a site walk with GlobalLandlord.`
  if (shorter.length >= 120 && shorter.length <= 155) return shorter
  return fitText(shorter, 155)
}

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

  if (cleanPath === '/admin') {
    return 'admin'
  }

  if (cleanPath === '/') {
    if (hash === '#all-lands' || hash === '#lands') return 'all-lands'
    if (hash === '#terms') return 'terms'
    if (hash === '#privacy') return 'privacy'
    return 'home'
  }

  if (cleanPath === '/lands' || cleanPath === '/all-lands') {
    return 'all-lands'
  }

  if (cleanPath.startsWith('/lands/')) {
    const matched = getPropertyFromUrl(pathname, search, hash)
    return matched ? 'all-lands' : 'not-found'
  }

  if (cleanPath === '/terms' || cleanPath === '/terms-of-service') {
    return 'terms'
  }

  if (cleanPath === '/privacy' || cleanPath === '/privacy-policy') {
    return 'privacy'
  }

  return 'not-found'
}

export function getPropertyFromUrl(pathname = '/', search = '', hash = '') {
  let slugOrId = null

  const cleanPath = (pathname || '/').replace(/\/+$/, '')
  if (cleanPath.startsWith('/lands/')) {
    slugOrId = decodeURIComponent(cleanPath.slice('/lands/'.length).split('/')[0])
  }

  if (!slugOrId && search) {
    const params = new URLSearchParams(search)
    slugOrId = params.get('property')
  }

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
  if (view === 'admin') {
    return {
      title: 'Admin Core Trackers & SEO Audit | GlobalLandlord',
      description: 'Internal SEO health audit, Core Web Vitals monitor, redirect controls, and lead intent analytics.',
      canonical: `${SITE_URL}/admin/`,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: 'website',
      robots: 'noindex, nofollow',
      noindex: true,
      keywords: '',
    }
  }

  if (view === 'not-found') {
    return {
      title: 'Page Not Found (404) | GlobalLandlord Nigeria',
      description: 'The requested page could not be found. Browse verified C of O land listings in Abakaliki and Ebonyi State.',
      canonical: `${SITE_URL}/lands/`,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: 'website',
      robots: 'noindex, nofollow',
      noindex: true,
      keywords: '',
    }
  }

  if (selectedProperty) {
    const propPath = getPropertyUrlPath(selectedProperty)
    const canonical = `${SITE_URL}${propPath}`
    const title = buildPropertyTitle(selectedProperty)
    const description = buildPropertyDescription(selectedProperty)
    const ogImage = selectedProperty.img?.startsWith('http')
      ? selectedProperty.img
      : `${SITE_URL}${selectedProperty.img}`

    return {
      title,
      description,
      canonical,
      ogImage,
      ogType: 'product',
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      noindex: false,
      keywords: `${selectedProperty.title}, ${selectedProperty.city} land for sale, Ebonyi State C of O land, ${selectedProperty.address}, GlobalLandlord, Christian Onuoha`,
    }
  }

  if (view === 'all-lands') {
    return {
      title: 'Ebonyi & Abakaliki Verified Land Listings | GlobalLandlord',
      description:
        'Browse verified C of O and Registered Survey plots in GRA Abakaliki, Centenary City, International Market & Ntezi with instant allocation.',
      canonical: `${SITE_URL}/lands/`,
      ogImage: `${SITE_URL}/Assets/three.jpg`,
      ogType: 'website',
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      noindex: false,
      keywords:
        'land for sale in Abakaliki, Ebonyi State real estate, GRA Abakaliki plots, Centenary City Abakaliki land price, Ntezi land banking, diaspora land investment Nigeria, C of O land Ebonyi',
    }
  }

  if (view === 'terms') {
    return {
      title: 'Terms of Service & Title Verification | GlobalLandlord NG',
      description:
        'Review GlobalLandlord Terms of Service covering C of O title verification, Ministry of Lands charting, corporate payment security, and beacon allocation.',
      canonical: `${SITE_URL}/terms/`,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: 'website',
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      noindex: false,
      keywords:
        'GlobalLandlord terms of service, Nigerian land purchase agreement, C of O verification Ebonyi, diaspora power of attorney land Nigeria',
    }
  }

  if (view === 'privacy') {
    return {
      title: 'Privacy Policy & NDPA Compliance | GlobalLandlord Nigeria',
      description:
        'Learn how GlobalLandlord protects client KYC records, Deed of Assignment details, and diaspora investor data under the Nigeria Data Protection Act.',
      canonical: `${SITE_URL}/privacy/`,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: 'website',
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      noindex: false,
      keywords:
        'GlobalLandlord privacy policy, NDPA real estate compliance Nigeria, safe diaspora land buying',
    }
  }

  return {
    title: 'GlobalLandlord | Verified Land & Real Estate Portfolios',
    description:
      'Acquire verified, dispute-free land and prime real estate portfolios with transparent title documentation and trusted advisory for global investors.',
    canonical: `${SITE_URL}/`,
    ogImage: DEFAULT_OG_IMAGE,
    ogType: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    noindex: false,
    keywords:
      'GlobalLandlord, verified land portfolios, real estate investment advisory, diaspora property acquisition, verified land titles, Christian Onuoha',
  }
}

export function buildStructuredDataGraph(view = 'home', selectedProperty = null) {
  if (view === 'admin' || view === 'not-found') {
    return null
  }

  const agent = agents[0]
  const offerExtras = buildOfferExtras()
  const ratingAndReviews = buildProductRatingAndReviews()

  const authorPersonSchema = {
    '@type': 'Person',
    '@id': `${SITE_URL}/#author`,
    name: agent?.name || 'Christian Onuoha',
    jobTitle: agent?.role || 'Real Estate Consultant & Marketer',
    image: `${SITE_URL}/Assets/CEO_image.jpg`,
    worksFor: { '@id': `${SITE_URL}/#organization` },
    sameAs: [
      agent?.facebook,
      agent?.twitter,
      agent?.linkedin,
      'https://www.instagram.com/christian_onuoha2.0',
      'https://www.youtube.com/@GlobalChristianonuoha',
    ].filter(Boolean),
  }

  const realEstateAgentSchema = {
    '@type': ['RealEstateAgent', 'LocalBusiness', 'Organization'],
    '@id': `${SITE_URL}/#organization`,
    name: 'GlobalLandlord',
    alternateName: 'The Global Landlord Real Estate Advisory',
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/favicon.png`,
    image: `${SITE_URL}/Assets/CEO_image.jpg`,
    description:
      'Global real estate consultancy helping investors acquire verified land and prime commercial properties with transparent title documentation.',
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
    founder: { '@id': `${SITE_URL}/#author` },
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

  const graph = [realEstateAgentSchema, authorPersonSchema, websiteSchema, breadcrumbSchema]

  if (selectedProperty) {
    const propUrl = `${SITE_URL}${getPropertyUrlPath(selectedProperty)}`
    graph.push({
      '@type': 'Product',
      '@id': `${propUrl}#product`,
      name: selectedProperty.title,
      description: `${selectedProperty.description} Located at ${selectedProperty.address}. Title: ${selectedProperty.titleDeed}.`,
      image: `${SITE_URL}${selectedProperty.img}`,
      url: propUrl,
      brand: { '@type': 'Brand', name: 'GlobalLandlord' },
      ...ratingAndReviews,
      offers: {
        '@type': 'Offer',
        url: propUrl,
        priceCurrency: 'NGN',
        price: String(selectedProperty.numericPrice || 0),
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@id': `${SITE_URL}/#organization` },
        ...offerExtras,
      },
    })
    graph.push({
      '@type': 'Article',
      '@id': `${propUrl}#article`,
      headline: `${selectedProperty.title} Buyer Guide — ${selectedProperty.city}, Ebonyi State`,
      description: buildPropertyDescription(selectedProperty),
      image: `${SITE_URL}${selectedProperty.img}`,
      author: { '@id': `${SITE_URL}/#author` },
      publisher: { '@id': `${SITE_URL}/#organization` },
      mainEntityOfPage: propUrl,
      datePublished: '2026-11-15',
      dateModified: '2026-12-06',
    })
  } else if (view === 'terms' || view === 'privacy') {
    const meta = getRouteSeoMeta(view, null)
    graph.push({
      '@type': 'Article',
      '@id': `${meta.canonical}#article`,
      headline: view === 'terms' ? 'Terms of Service & Land Acquisition Protocol' : 'Privacy Policy & NDPA Compliance',
      description: meta.description,
      author: { '@id': `${SITE_URL}/#author` },
      publisher: { '@id': `${SITE_URL}/#organization` },
      mainEntityOfPage: meta.canonical,
      datePublished: '2026-11-15',
      dateModified: '2026-12-06',
    })
  } else {
    graph.push(propertyItemListSchema, faqSchema)
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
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
  setMetaTag('meta[name="robots"]', 'name', 'robots', meta.robots)
  if (meta.keywords) {
    setMetaTag('meta[name="keywords"]', 'name', 'keywords', meta.keywords)
  }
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
  const graph = buildStructuredDataGraph(view, selectedProperty)
  if (!graph) {
    if (jsonLdEl) jsonLdEl.remove()
    return
  }

  if (!jsonLdEl) {
    jsonLdEl = document.createElement('script')
    jsonLdEl.id = 'globallandlord-jsonld'
    jsonLdEl.type = 'application/ld+json'
    document.head.appendChild(jsonLdEl)
  }
  jsonLdEl.textContent = JSON.stringify(graph)
}
