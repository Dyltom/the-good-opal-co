import {
  INSIGHTS_ENDPOINT,
  type ClientInsightEvent,
  type InsightDetail,
} from './events'
import {
  AD_CLICK_COOKIE,
  AD_CLICK_MAX_AGE_SECONDS,
  adClickIdFromSearch,
  formatAdClickId,
  parseAdClickId,
} from '@/lib/ads/click-id'

interface Entry {
  landing: string
  referrer?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
}

let entry: Entry | undefined

const GOOGLE_AD_CLICK_IDS = ['gclid', 'gbraid', 'wbraid']

function captureEntry(): Entry {
  if (entry) return entry
  const params = new URLSearchParams(window.location.search)
  const googleAd = !params.has('utm_source') && GOOGLE_AD_CLICK_IDS.some((id) => params.has(id))
  entry = {
    landing: window.location.pathname,
    referrer: document.referrer || undefined,
    utmSource: params.get('utm_source') ?? (googleAd ? 'google' : undefined),
    utmMedium: params.get('utm_medium') ?? (googleAd ? 'cpc' : undefined),
    utmCampaign: params.get('utm_campaign') ?? undefined,
  }
  return entry
}

export function rememberAdClick(): void {
  if (typeof window === 'undefined') return
  const previous = parseAdClickId(
    document.cookie
      .split('; ')
      .find((part) => part.startsWith(`${AD_CLICK_COOKIE}=`))
      ?.slice(AD_CLICK_COOKIE.length + 1)
  )
  const click = adClickIdFromSearch(window.location.search, new Date(), previous)
  if (!click) return
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${AD_CLICK_COOKIE}=${formatAdClickId(click)}; Max-Age=${AD_CLICK_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`
}

export function landingPath(): string | undefined {
  return typeof window === 'undefined' ? undefined : captureEntry().landing
}

export interface InsightOptions {
  path?: string
  productId?: string
  value?: number
  detail?: InsightDetail
}

export function captureInsight(name: ClientInsightEvent, options: InsightOptions = {}): void {
  if (typeof window === 'undefined') return
  const path = options.path ?? window.location.pathname
  if (path.startsWith('/admin')) return
  try {
    const { landing, referrer, utmSource, utmMedium, utmCampaign } = captureEntry()
    const body = JSON.stringify({
      name,
      path,
      landing,
      referrer: referrer?.slice(0, 500),
      utmSource: utmSource?.slice(0, 100),
      utmMedium: utmMedium?.slice(0, 100),
      utmCampaign: utmCampaign?.slice(0, 100),
      productId: options.productId,
      value: options.value,
      detail: options.detail,
    })
    if (navigator.sendBeacon?.(INSIGHTS_ENDPOINT, body)) return
    void fetch(INSIGHTS_ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => {})
  } catch {
    return
  }
}
