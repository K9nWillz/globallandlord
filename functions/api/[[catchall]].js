import { handleCloudflareApiRequest } from '../../src/server/cfApi.js'

export async function onRequest(context) {
  return handleCloudflareApiRequest(context.request, context.env)
}
