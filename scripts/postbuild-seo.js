import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { properties } from '../src/data/listings.js'
import { injectSeoIntoHtml } from '../src/utils/htmlSeo.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')

function patchFile(relPath, view, selectedProperty = null) {
  const filePath = path.join(distDir, relPath)
  if (!fs.existsSync(filePath)) return false
  const rawHtml = fs.readFileSync(filePath, 'utf8')
  const updatedHtml = injectSeoIntoHtml(rawHtml, view, selectedProperty)
  fs.writeFileSync(filePath, updatedHtml, 'utf8')
  return true
}

function run() {
  if (!fs.existsSync(distDir)) {
    console.warn('[postbuild-seo] dist/ not found, skipping.')
    return
  }

  let patched = 0
  if (patchFile('index.html', 'home', null)) patched++
  if (patchFile('lands/index.html', 'all-lands', null)) patched++
  if (patchFile('terms/index.html', 'terms', null)) patched++
  if (patchFile('privacy/index.html', 'privacy', null)) patched++

  for (const property of properties) {
    if (patchFile(`lands/${property.slug}/index.html`, 'all-lands', property)) {
      patched++
    }
  }

  console.log(`[postbuild-seo] Injected unique canonical, meta tags, social cards, and JSON-LD into ${patched} prerendered HTML files.`)
}

run()
