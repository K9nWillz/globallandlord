import { handleCloudflareApiRequest } from './src/server/cfApi.js'

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      return handleCloudflareApiRequest(request, env)
    }
    if (env?.ASSETS) {
      return env.ASSETS.fetch(request)
    }
    return new Response('Not Found', { status: 404 })
  },
}
