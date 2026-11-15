import React from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.jsx'
import { properties } from './data/listings.js'
import {
  getViewFromLocation,
  getPropertyFromUrl,
  getPropertyUrlPath,
  getRouteSeoMeta,
} from './utils/seo.js'

export function prerender(data = {}) {
  const url = data?.url || '/'
  const view = getViewFromLocation(url, '', '')
  const matchedProperty = getPropertyFromUrl(url, '', '')
  const meta = getRouteSeoMeta(view, matchedProperty)

  const propertyLinks = properties.map((p) => getPropertyUrlPath(p))

  return {
    html: renderToString(
      <React.StrictMode>
        <App initialUrl={url} />
      </React.StrictMode>
    ),
    links: new Set(['/', '/lands/', '/terms/', '/privacy/', ...propertyLinks]),
    head: {
      lang: 'en',
      title: meta.title,
    },
  }
}

