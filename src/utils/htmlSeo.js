import { getRouteSeoMeta, buildStructuredDataGraph } from './seo.js'

function escapeHtmlAttr(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function replaceMetaContent(html, attrName, attrVal, content) {
  const escaped = escapeHtmlAttr(content)
  const regex = new RegExp(
    `<meta\\s+[^>]*${attrName}=["']${attrVal}["'][^>]*>`,
    'is'
  )
  const replacement = `<meta ${attrName}="${attrVal}" content="${escaped}" />`
  if (regex.test(html)) {
    return html.replace(regex, replacement)
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`)
}

export function injectSeoIntoHtml(html, view = 'home', selectedProperty = null) {
  const meta = getRouteSeoMeta(view, selectedProperty)
  const graph = buildStructuredDataGraph(view, selectedProperty)

  let out = html
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(meta.title)}</title>`)
  out = replaceMetaContent(out, 'name', 'description', meta.description)
  out = replaceMetaContent(out, 'name', 'robots', meta.robots)
  if (meta.keywords) {
    out = replaceMetaContent(out, 'name', 'keywords', meta.keywords)
  }
  out = replaceMetaContent(out, 'property', 'og:type', meta.ogType)
  out = replaceMetaContent(out, 'property', 'og:title', meta.title)
  out = replaceMetaContent(out, 'property', 'og:description', meta.description)
  out = replaceMetaContent(out, 'property', 'og:url', meta.canonical)
  out = replaceMetaContent(out, 'property', 'og:image', meta.ogImage)
  out = replaceMetaContent(out, 'name', 'twitter:title', meta.title)
  out = replaceMetaContent(out, 'name', 'twitter:description', meta.description)
  out = replaceMetaContent(out, 'name', 'twitter:image', meta.ogImage)

  const canonicalRegex = /<link\s+[^>]*rel=["']canonical["'][^>]*>/i
  const canonicalTag = `<link rel="canonical" href="${escapeHtmlAttr(meta.canonical)}" />`
  if (canonicalRegex.test(out)) {
    out = out.replace(canonicalRegex, canonicalTag)
  } else {
    out = out.replace('</head>', `    ${canonicalTag}\n  </head>`)
  }

  const jsonLdRegex = /<script\s+id=["']globallandlord-jsonld["'][^>]*>[\s\S]*?<\/script>/i
  if (graph) {
    const safeJson = JSON.stringify(graph).replace(/<\/script>/gi, '<\\/script>')
    const jsonLdTag = `<script id="globallandlord-jsonld" type="application/ld+json">${safeJson}</script>`
    if (jsonLdRegex.test(out)) {
      out = out.replace(jsonLdRegex, jsonLdTag)
    } else {
      out = out.replace('</head>', `    ${jsonLdTag}\n  </head>`)
    }
  } else if (jsonLdRegex.test(out)) {
    out = out.replace(jsonLdRegex, '')
  }

  if (view !== 'home') {
    out = out.replace(/<link\s+[^>]*href=["']\/Assets\/hero-estate[^"']*["'][^>]*>\s*/gi, '')
  }

  return out
}
