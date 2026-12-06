import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { properties } from '../src/data/listings.js'
import { SITE_URL, getPropertyUrlPath } from '../src/utils/seo.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')

function escapeXml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function generateSitemapXml(customLastmod) {
  const lastmod = customLastmod || new Date().toISOString().split('T')[0]

  const staticRoutes = [
    {
      loc: `${SITE_URL}/`,
      lastmod,
      changefreq: 'weekly',
      priority: '1.0',
      images: [
        {
          loc: `${SITE_URL}/Assets/hero-estate.webp`,
          title: 'GlobalLandlord Verified C of O Land Estates in Abakaliki, Ebonyi State',
          caption: 'Verified residential and commercial land layouts in Abakaliki and Ebonyi State, Nigeria.',
        },
      ],
    },
    {
      loc: `${SITE_URL}/lands/`,
      lastmod,
      changefreq: 'weekly',
      priority: '0.9',
      images: [],
    },
    {
      loc: `${SITE_URL}/terms/`,
      lastmod,
      changefreq: 'monthly',
      priority: '0.4',
      images: [],
    },
    {
      loc: `${SITE_URL}/privacy/`,
      lastmod,
      changefreq: 'monthly',
      priority: '0.4',
      images: [],
    },
  ]

  const propertyRoutes = properties
    .filter((property) => !property.draft && !property.noindex)
    .map((property) => {
      const cleanPath = getPropertyUrlPath(property)
      const imageUrl = property.img?.startsWith('http')
        ? property.img
        : `${SITE_URL}${property.img || '/Assets/hero-estate.webp'}`

      return {
        loc: `${SITE_URL}${cleanPath}`,
        lastmod,
        changefreq: 'weekly',
        priority: '0.85',
        images: [
          {
            loc: imageUrl,
            title: `${property.title} - ${property.price} (${property.titleDeed || 'Verified C of O'})`,
            caption: `${property.title} located at ${property.address || 'Abakaliki, Ebonyi State'}. ${property.description || ''}`.trim(),
          },
        ],
      }
    })

  const allRoutes = [...staticRoutes, ...propertyRoutes]

  const urlEntries = allRoutes
    .map((route) => {
      const imageTags = (route.images || [])
        .map(
          (img) => `    <image:image>
      <image:loc>${escapeXml(img.loc)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
      <image:caption>${escapeXml(img.caption)}</image:caption>
    </image:image>`
        )
        .join('\n')

      return `  <url>
    <loc>${escapeXml(route.loc)}</loc>
    <lastmod>${escapeXml(route.lastmod)}</lastmod>
    <changefreq>${escapeXml(route.changefreq)}</changefreq>
    <priority>${escapeXml(route.priority)}</priority>${imageTags ? `\n${imageTags}` : ''}
  </url>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
${urlEntries}
</urlset>
`
}

export function generateCloudflareRedirects() {
  const lines = [
    '/all-lands /lands/ 301',
    '/all-lands/ /lands/ 301',
    '/properties /lands/ 301',
    '/properties/ /lands/ 301',
    '/privacy-policy /privacy/ 301',
    '/privacy-policy/ /privacy/ 301',
    '/terms-of-service /terms/ 301',
    '/terms-of-service/ /terms/ 301',
  ]
  return `${lines.join('\n')}\n`
}

export function writeSitemapFiles() {
  const xml = generateSitemapXml()
  const publicSitemapPath = path.join(rootDir, 'public', 'sitemap.xml')

  fs.mkdirSync(path.dirname(publicSitemapPath), { recursive: true })
  fs.writeFileSync(publicSitemapPath, xml, 'utf8')
  fs.writeFileSync(path.join(rootDir, 'public', '_redirects'), generateCloudflareRedirects(), 'utf8')

  const distDir = path.join(rootDir, 'dist')
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf8')
    fs.writeFileSync(path.join(distDir, '_redirects'), generateCloudflareRedirects(), 'utf8')
  }

  return {
    count: 4 + properties.length,
    publicSitemapPath,
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const res = writeSitemapFiles()
  console.log(
    `[sitemap] Generated dynamic sitemap.xml with ${res.count} clean URLs (4 static pages + ${properties.length} property pages).`
  )
}
