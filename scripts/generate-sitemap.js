import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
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
          loc: `${SITE_URL}/Assets/BG.jpg`,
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

  const propertyRoutes = properties.map((property) => {
    const cleanPath = getPropertyUrlPath(property)
    const imageUrl = property.img?.startsWith('http')
      ? property.img
      : `${SITE_URL}${property.img || '/Assets/BG.jpg'}`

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

function writeSitemapFiles() {
  const xml = generateSitemapXml()
  const publicSitemapPath = path.join(rootDir, 'public', 'sitemap.xml')

  fs.mkdirSync(path.dirname(publicSitemapPath), { recursive: true })
  fs.writeFileSync(publicSitemapPath, xml, 'utf8')

  const distDir = path.join(rootDir, 'dist')
  if (fs.existsSync(distDir)) {
    const distSitemapPath = path.join(distDir, 'sitemap.xml')
    fs.writeFileSync(distSitemapPath, xml, 'utf8')
  }

  console.log(
    `[sitemap] Generated dynamic sitemap.xml with ${4 + properties.length} clean URLs (4 static pages + ${properties.length} property pages).`
  )
}

writeSitemapFiles()
