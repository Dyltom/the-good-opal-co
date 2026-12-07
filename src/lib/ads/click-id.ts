export const AD_CLICK_COOKIE = 'goc_ad_click'
export const AD_CLICK_METADATA_KEY = 'adClickId'
export const AD_CLICK_MAX_AGE_SECONDS = 90 * 24 * 60 * 60

export const GOOGLE_CLICK_ID_TYPES = ['gclid', 'gbraid', 'wbraid'] as const
export const AD_CLICK_ID_TYPES = [...GOOGLE_CLICK_ID_TYPES, 'fbclid'] as const
export type AdClickIdType = (typeof AD_CLICK_ID_TYPES)[number]
export type GoogleClickIdType = (typeof GOOGLE_CLICK_ID_TYPES)[number]

export interface AdClickId {
  type: AdClickIdType
  id: string
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,200}$/
const FBC_PATTERN = /^fb\.1\.\d{13}\.[A-Za-z0-9_-]{1,180}$/
const FBCLID_PATTERN = /^[A-Za-z0-9_-]{1,180}$/

function isAdClickIdType(value: string): value is AdClickIdType {
  return AD_CLICK_ID_TYPES.some((type) => type === value)
}

export function parseAdClickId(raw: string | null | undefined): AdClickId | null {
  if (!raw) return null
  const separator = raw.indexOf(':')
  if (separator < 0) return null
  const type = raw.slice(0, separator)
  const id = raw.slice(separator + 1)
  if (!isAdClickIdType(type)) return null
  if (!(type === 'fbclid' ? FBC_PATTERN : ID_PATTERN).test(id)) return null
  return { type, id }
}

export function isGoogleClickId(click: AdClickId): click is AdClickId & { type: GoogleClickIdType } {
  return GOOGLE_CLICK_ID_TYPES.some((type) => type === click.type)
}

function fbclidOf(fbc: string): string {
  return fbc.split('.').slice(3).join('.')
}

export function formatAdClickId({ type, id }: AdClickId): string {
  return `${type}:${id}`
}

export function adClickIdFromSearch(
  search: string,
  now: Date = new Date(),
  previous: AdClickId | null = null
): AdClickId | null {
  const params = new URLSearchParams(search)
  for (const type of GOOGLE_CLICK_ID_TYPES) {
    const parsed = parseAdClickId(`${type}:${params.get(type) ?? ''}`)
    if (parsed) return parsed
  }
  const fbclid = params.get('fbclid') ?? ''
  if (!FBCLID_PATTERN.test(fbclid)) return null
  if (previous?.type === 'fbclid' && fbclidOf(previous.id) === fbclid) return previous
  return { type: 'fbclid', id: `fb.1.${now.getTime()}.${fbclid}` }
}
