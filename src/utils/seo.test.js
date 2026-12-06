import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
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
import {
  classifyReferrer,
  computeP75,
  gradeWebVital,
  isBotUserAgent,
  detectDeviceType,
  hashDailySession,
} from './analytics.js'
import { runMigrations, rollbackLastMigration, listAppliedMigrations } from '../../db/migrate.js'

test('all property URL paths use clean slug format ending in /', () => {
  for (const prop of properties) {
    const slug = getPropertySlug(prop)
    const urlPath = getPropertyUrlPath(prop)
    assert.ok(slug.length > 0)
    assert.equal(urlPath, `/lands/${slug}/`)
    assert.ok(urlPath.endsWith('/'))
  }
})

test('getViewFromLocation resolves clean, admin, and 404 routes cleanly', () => {
  assert.equal(getViewFromLocation('/'), 'home')
  assert.equal(getViewFromLocation('/lands/'), 'all-lands')
  assert.equal(getViewFromLocation('/lands'), 'all-lands')
  assert.equal(getViewFromLocation('/lands/noble-estate-gra/'), 'all-lands')
  assert.equal(getViewFromLocation('/terms/'), 'terms')
  assert.equal(getViewFromLocation('/privacy/'), 'privacy')
  assert.equal(getViewFromLocation('/admin/'), 'admin')
  assert.equal(getViewFromLocation('/admin'), 'admin')
  assert.equal(getViewFromLocation('/does-not-exist'), 'not-found')
  assert.equal(getViewFromLocation('/lands/non-existent-estate/'), 'not-found')
})

test('getPropertyFromUrl matches clean path with or without trailing slash', () => {
  const withSlash = getPropertyFromUrl('/lands/noble-estate-gra/', '', '')
  const withoutSlash = getPropertyFromUrl('/lands/noble-estate-gra', '', '')
  assert.equal(withSlash?.slug, 'noble-estate-gra')
  assert.equal(withoutSlash?.slug, 'noble-estate-gra')
})

test('canonical URLs end in / and SEO titles/descriptions meet length guidelines', () => {
  const checks = [
    getRouteSeoMeta('home'),
    getRouteSeoMeta('all-lands'),
    getRouteSeoMeta('terms'),
    getRouteSeoMeta('privacy'),
    ...properties.map((p) => getRouteSeoMeta('all-lands', p)),
  ]

  for (const meta of checks) {
    assert.ok(meta.canonical.startsWith(SITE_URL))
    assert.ok(meta.canonical.endsWith('/'))
    assert.ok(meta.title.length >= 45 && meta.title.length <= 60, `Title out of range (${meta.title.length}): ${meta.title}`)
    assert.ok(meta.description.length >= 120 && meta.description.length <= 155, `Description out of range (${meta.description.length}): ${meta.description}`)
    assert.equal(meta.noindex, false)
  }

  assert.equal(getRouteSeoMeta('admin').noindex, true)
  assert.equal(getRouteSeoMeta('not-found').noindex, true)
})

test('JSON-LD schemas include Merchant listings, Article/Person on property pages, and BreadcrumbList', () => {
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
    assert.equal(offer.shippingDetails?.['@type'], 'OfferShippingDetails')
  }

  const propGraph = buildStructuredDataGraph('all-lands', properties[0])
  assert.ok(propGraph['@graph'].some((n) => n['@type'] === 'Article'))
  assert.ok(propGraph['@graph'].some((n) => n['@type'] === 'Person'))
  assert.ok(propGraph['@graph'].some((n) => n['@type'] === 'BreadcrumbList'))
  assert.equal(buildStructuredDataGraph('admin'), null)
})

test('llms.txt, robots.txt, and ai-catalog.json pass agentic & crawl checks', () => {
  const llms = fs.readFileSync(path.resolve('public/llms.txt'), 'utf8')
  assert.match(llms, /^#\s+\S+/m, 'llms.txt must contain an H1 header')
  assert.match(llms, /\[[^\]]+\]\(https:\/\/thegloballandlord\.com\/[^)]*\)/, 'llms.txt must contain Markdown links')

  const robots = fs.readFileSync(path.resolve('public/robots.txt'), 'utf8')
  assert.match(robots, /OAI-SearchBot/)
  assert.match(robots, /Claude-SearchBot/)
  assert.match(robots, /PerplexityBot/)
  assert.match(robots, /Disallow: \/admin/)
  assert.match(robots, /Disallow: \/api/)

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
  assert.equal(/Ebonyi Ministry of Lands Verifiable|Nigeria Land Use Act|NDPC Nigeria|with Ministry of Lands charting/i.test(guideSrc), false)
  assert.equal(/Ebonyi Land[\s\S]*C of O Verification FAQs/.test(faqSrc), false)
  assert.match(faqSrc, /Got[\s\S]*Questions\?/)
  assert.equal(/Acquired two plots|The plot I bought/i.test(listingsSrc), false)

  const homeMeta = getRouteSeoMeta('home')
  assert.equal(/100%|Abakaliki|Ebonyi/i.test(`${homeMeta.title} ${homeMeta.description}`), false)
  assert.ok(homeMeta.ogImage.endsWith('/Assets/og-logo.jpg'))
})

test('analytics helpers classify AI search referrers, detect bots, and compute P75 vitals', () => {
  assert.deepEqual(classifyReferrer('https://chatgpt.com/c/123'), {
    domain: 'chatgpt.com',
    channel: 'AI Search',
  })
  assert.deepEqual(classifyReferrer('https://www.perplexity.ai/search?q=land'), {
    domain: 'perplexity.ai',
    channel: 'AI Search',
  })
  assert.deepEqual(classifyReferrer('https://www.google.com/search?q=abakaliki+land'), {
    domain: 'google.com',
    channel: 'Search',
  })
  assert.deepEqual(classifyReferrer('https://www.instagram.com/'), {
    domain: 'instagram.com',
    channel: 'Social',
  })
  assert.deepEqual(classifyReferrer(''), {
    domain: 'direct',
    channel: 'Direct',
  })

  assert.equal(isBotUserAgent('Mozilla/5.0 (compatible; OAI-SearchBot/1.0)'), true)
  assert.equal(isBotUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), false)
  assert.equal(detectDeviceType('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'Mobile')
  assert.equal(detectDeviceType('Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0.0.0'), 'Desktop')

  const h1 = hashDailySession('1.2.3.4', 'UA', 'salt', new Date('2026-12-06T10:00:00Z'))
  const h2 = hashDailySession('1.2.3.4', 'UA', 'salt', new Date('2026-12-07T10:00:00Z'))
  assert.notEqual(h1, h2)

  assert.equal(computeP75([1000, 1500, 2000, 3000]), 2000)
  assert.equal(gradeWebVital('LCP', 2100), 'good')
  assert.equal(gradeWebVital('INP', 250), 'needs-improvement')
  assert.equal(gradeWebVital('CLS', 0.3), 'poor')
})

test('SQLite database migrations are idempotent and cleanly reversible', () => {
  const memDb = new DatabaseSync(':memory:')
  const applied = runMigrations(memDb)
  assert.deepEqual(applied, ['001_initial_tracker', '002_seed_redirects'])
  assert.equal(listAppliedMigrations(memDb).length, 2)

  // Seeded redirects exist
  const seeded = memDb.prepare('SELECT COUNT(*) AS c FROM redirects').get()
  assert.ok(seeded.c >= 6)

  // Rollback 002
  const rolled1 = rollbackLastMigration(memDb)
  assert.equal(rolled1, '002_seed_redirects')
  assert.equal(memDb.prepare('SELECT COUNT(*) AS c FROM redirects').get().c, 0)

  // Rollback 001
  const rolled2 = rollbackLastMigration(memDb)
  assert.equal(rolled2, '001_initial_tracker')
  assert.equal(listAppliedMigrations(memDb).length, 0)

  // Re-apply cleanly
  const reapplied = runMigrations(memDb)
  assert.deepEqual(reapplied, ['001_initial_tracker', '002_seed_redirects'])
})
