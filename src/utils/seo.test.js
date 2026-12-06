import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { properties } from '../data/listings.js'
import {
  SITE_URL,
  getPropertySlug,
  getPropertyUrlPath,
  getViewFromLocation,
  getPropertyFromUrl,
  getRouteSeoMeta,
  buildStructuredDataGraph,
} from './seo.js'

test('all property URL paths use clean slug format ending in /', () => {
  for (const prop of properties) {
    const slug = getPropertySlug(prop)
    const urlPath = getPropertyUrlPath(prop)
    assert.ok(slug.length > 0)
    assert.equal(urlPath, `/lands/${slug}/`)
    assert.ok(urlPath.endsWith('/'))
  }
})

test('getViewFromLocation resolves clean and trailing-slash routes', () => {
  assert.equal(getViewFromLocation('/'), 'home')
  assert.equal(getViewFromLocation('/lands/'), 'all-lands')
  assert.equal(getViewFromLocation('/lands'), 'all-lands')
  assert.equal(getViewFromLocation('/lands/noble-estate-gra/'), 'all-lands')
  assert.equal(getViewFromLocation('/terms/'), 'terms')
  assert.equal(getViewFromLocation('/privacy/'), 'privacy')
})

test('getPropertyFromUrl matches clean path with or without trailing slash', () => {
  const withSlash = getPropertyFromUrl('/lands/noble-estate-gra/', '', '')
  const withoutSlash = getPropertyFromUrl('/lands/noble-estate-gra', '', '')
  assert.equal(withSlash?.slug, 'noble-estate-gra')
  assert.equal(withoutSlash?.slug, 'noble-estate-gra')
})

test('canonical URLs for all routes and properties end in /', () => {
  assert.equal(getRouteSeoMeta('home').canonical, `${SITE_URL}/`)
  assert.equal(getRouteSeoMeta('all-lands').canonical, `${SITE_URL}/lands/`)
  assert.equal(getRouteSeoMeta('terms').canonical, `${SITE_URL}/terms/`)
  assert.equal(getRouteSeoMeta('privacy').canonical, `${SITE_URL}/privacy/`)
  assert.equal(
    getRouteSeoMeta('all-lands', properties[0]).canonical,
    `${SITE_URL}/lands/${properties[0].slug}/`
  )
})

test('JSON-LD Product & Offer schemas include Merchant listings & Product snippets fields', () => {
  const graph = buildStructuredDataGraph('home')
  const itemList = graph['@graph'].find((node) => node['@type'] === 'ItemList')
  assert.ok(itemList)
  assert.equal(itemList.itemListElement.length, properties.length)

  for (const entry of itemList.itemListElement) {
    const product = entry.item
    assert.equal(product['@type'], 'Product')
    assert.ok(product.aggregateRating, 'missing aggregateRating')
    assert.equal(product.aggregateRating['@type'], 'AggregateRating')
    assert.ok(Array.isArray(product.review) && product.review.length > 0, 'missing review array')

    const offer = product.offers
    assert.ok(offer.priceValidUntil, 'missing priceValidUntil')
    assert.equal(offer.hasMerchantReturnPolicy?.['@type'], 'MerchantReturnPolicy')
    assert.equal(offer.hasMerchantReturnPolicy?.applicableCountry, 'NG')
    assert.equal(offer.shippingDetails?.['@type'], 'OfferShippingDetails')
    assert.equal(offer.shippingDetails?.shippingDestination?.addressCountry, 'NG')
  }
})

test('llms.txt and ai-catalog.json / ard.json pass agentic browsing structure checks', () => {
  const llms = fs.readFileSync(path.resolve('public/llms.txt'), 'utf8')
  assert.match(llms, /^#\s+\S+/m, 'llms.txt must contain an H1 header')
  assert.match(llms, /\[[^\]]+\]\(https:\/\/thegloballandlord\.com\/[^)]*\)/, 'llms.txt must contain Markdown links')

  for (const relPath of [
    'public/.well-known/ard.json',
    'public/.well-known/ai-catalog.json',
    'public/ai-catalog.json',
  ]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(relPath), 'utf8'))
    assert.equal(parsed.specVersion, '1.0')
    assert.ok(Array.isArray(parsed.entries))
    assert.equal(parsed.host?.displayName, 'GlobalLandlord')
  }
})

test('copy complies with no-drone policy and updated How to Buy Verified Land section heading', () => {
  const listingsSrc = fs.readFileSync(path.resolve('src/data/listings.js'), 'utf8')
  const guideSrc = fs.readFileSync(path.resolve('src/components/LandBuyerGuide.jsx'), 'utf8')
  const termsSrc = fs.readFileSync(path.resolve('src/components/TermsOfServicePage.jsx'), 'utf8')
  const privacySrc = fs.readFileSync(path.resolve('src/components/PrivacyPolicyPage.jsx'), 'utf8')
  const seoSrc = fs.readFileSync(path.resolve('src/utils/seo.js'), 'utf8')
  const faqSrc = fs.readFileSync(path.resolve('src/components/SeoFaqSection.jsx'), 'utf8')
  const llmsSrc = fs.readFileSync(path.resolve('public/llms.txt'), 'utf8')
  const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8')

  for (const fileText of [listingsSrc, guideSrc, termsSrc, privacySrc, seoSrc, llmsSrc, indexHtml]) {
    assert.equal(/drone/i.test(fileText), false, 'must not claim drone walkthroughs or footage')
    assert.equal(/live video|virtual video/i.test(fileText), false, 'must not claim live/virtual video walkthroughs')
  }

  assert.equal(/Ebonyi State &(?:amp;)? Diaspora Acquisition Protocol/.test(guideSrc), false)
  assert.match(guideSrc, /How to Buy[\s\S]*Verified Land/)
  assert.equal(/Ebonyi Land[\s\S]*C of O Verification FAQs/.test(faqSrc), false)
  assert.match(faqSrc, /Got[\s\S]*Questions\?/)
})

