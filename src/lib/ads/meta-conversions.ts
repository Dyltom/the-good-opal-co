import { request } from 'node:https'
import { APP_URL } from '@/lib/constants'
import { recordServerError } from '@/lib/insights/record'
import { parseAdClickId } from './click-id'

const GRAPH_API = 'https://graph.facebook.com/v21.0'

export interface MetaPurchase {
  reference: string
  adClickId?: string | null | undefined
  paidAt: string
  total: number
  currency?: string | null | undefined
  contentIds: string[]
}

export interface MetaConversionsEnv {
  META_PIXEL_ID?: string | undefined
  META_CAPI_TOKEN?: string | undefined
}

export type PostJson = (url: string, body: string) => Promise<void>

export interface MetaPurchaseRequest {
  url: string
  body: {
    data: {
      event_name: 'Purchase'
      event_id: string
      event_time: number
      action_source: 'website'
      event_source_url: string
      user_data: { fbc: string }
      custom_data: { value: number; currency: string; content_ids: string[]; content_type: 'product' }
    }[]
    access_token: string
  }
}

export function metaPurchaseRequest(purchase: MetaPurchase, env: MetaConversionsEnv): MetaPurchaseRequest | null {
  const pixelId = env.META_PIXEL_ID?.trim()
  const token = env.META_CAPI_TOKEN?.trim()
  const click = parseAdClickId(purchase.adClickId)
  if (!pixelId || !token || click?.type !== 'fbclid') return null
  return {
    url: `${GRAPH_API}/${encodeURIComponent(pixelId)}/events`,
    body: {
      data: [
        {
          event_name: 'Purchase',
          event_id: purchase.reference,
          event_time: Math.floor(new Date(purchase.paidAt).getTime() / 1000),
          action_source: 'website',
          event_source_url: `${APP_URL}/checkout/success`,
          user_data: { fbc: click.id },
          custom_data: {
            value: Math.round(purchase.total * 100) / 100,
            currency: (purchase.currency || 'AUD').toUpperCase(),
            content_ids: purchase.contentIds,
            content_type: 'product',
          },
        },
      ],
      access_token: token,
    },
  }
}

function postJsonOverIpv4(url: string, body: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const outgoing = request(
      url,
      {
        method: 'POST',
        family: 4,
        timeout: 5000,
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      },
      (response) => {
        let text = ''
        response.setEncoding('utf8')
        response.on('data', (chunk: string) => (text += chunk))
        response.on('end', () => {
          const status = response.statusCode ?? 0
          if (status >= 200 && status < 300) resolve()
          else reject(new Error(`Meta Conversions API returned ${status}: ${text.slice(0, 300)}`))
        })
      }
    )
    outgoing.on('timeout', () => outgoing.destroy(new Error('Meta Conversions API timed out')))
    outgoing.on('error', reject)
    outgoing.end(body)
  })
}

export async function reportMetaPurchase(
  purchase: MetaPurchase,
  env: MetaConversionsEnv = { META_PIXEL_ID: process.env['META_PIXEL_ID'], META_CAPI_TOKEN: process.env['META_CAPI_TOKEN'] },
  post: PostJson = postJsonOverIpv4
): Promise<boolean> {
  try {
    const outgoing = metaPurchaseRequest(purchase, env)
    if (!outgoing) return false
    await post(outgoing.url, JSON.stringify(outgoing.body))
    return true
  } catch (error) {
    await recordServerError({ kind: 'ads', path: '/api/meta/conversions', error, reference: purchase.reference })
    return false
  }
}
