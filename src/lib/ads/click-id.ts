export const AD_CLICK_COOKIE = 'goc_ad_click'
export const AD_CLICK_METADATA_KEY = 'adClickId'
export const AD_CLICK_MAX_AGE_SECONDS = 90 * 24 * 60 * 60

export const AD_CLICK_ID_TYPES = ['gclid', 'gbraid', 'wbraid'] as const
export type AdClickIdType = (typeof AD_CLICK_ID_TYPES)[number]

export interface AdClickId {
  type: AdClickIdType
  id: string
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,200}$/

function isAdClickIdType(value: string): value is AdClickIdType {
  return AD_CLICK_ID_TYPES.some((type) => type === value)
}

export function parseAdClickId(raw: string | null | undefined): AdClickId | null {
  if (!raw) return null
  const separator = raw.indexOf(':')
  if (separator < 0) return null
  const type = raw.slice(0, separator)
  const id = raw.slice(separator + 1)
  if (!isAdClickIdType(type) || !ID_PATTERN.test(id)) return null
  return { type, id }
}

export function formatAdClickId({ type, id }: AdClickId): string {
  return `${type}:${id}`
}

export function adClickIdFromSearch(search: string): AdClickId | null {
  const params = new URLSearchParams(search)
  for (const type of AD_CLICK_ID_TYPES) {
    const parsed = parseAdClickId(`${type}:${params.get(type) ?? ''}`)
    if (parsed) return parsed
  }
  return null
}
