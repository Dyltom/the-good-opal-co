declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
  }
}

export type MetaPixelEvent = 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase'

export function trackMetaPixel(
  name: MetaPixelEvent,
  parameters: { value: number; content_ids: string[] },
  eventID?: string
): void {
  if (typeof window === 'undefined' || !window.fbq) return
  try {
    window.fbq(
      'track',
      name,
      { ...parameters, currency: 'AUD', content_type: 'product' },
      ...(eventID ? [{ eventID }] : [])
    )
  } catch {
    return
  }
}
