import React from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.jsx'
import { getViewFromLocation, getRouteSeoMeta } from './utils/seo.js'

export function prerender(data = {}) {
  const url = data?.url || '/'
  const view = getViewFromLocation(url, '', '')
  const meta = getRouteSeoMeta(view, null)

  return {
    html: renderToString(
      <React.StrictMode>
        <App initialUrl={url} />
      </React.StrictMode>
    ),
    links: new Set(['/', '/lands', '/terms', '/privacy']),
    head: {
      lang: 'en',
      title: meta.title,
    },
  }
}
