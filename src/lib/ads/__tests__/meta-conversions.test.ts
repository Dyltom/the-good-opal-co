import { describe, expect, it, vi } from 'vitest'
import { reportMetaPurchase, type MetaPurchase } from '../meta-conversions'

vi.mock('@/lib/insights/record', () => ({ recordServerError: vi.fn(async () => undefined) }))

const env = { META_PIXEL_ID: '229101345066342', META_CAPI_TOKEN: 'token' }

function purchase(overrides: Partial<MetaPurchase> = {}): MetaPurchase {
  return {
    reference: 'cs_test_123',
    adClickId: 'fbclid:fb.1.1764374400000.IwAR1x_y',
    paidAt: '2025-11-29T00:00:10Z',
    total: 350,
    currency: 'aud',
    contentIds: ['GOC-001'],
    ...overrides,
  }
}

function recorder() {
  const sent: { url: string; body: unknown }[] = []
  return { sent, post: async (url: string, body: string) => void sent.push({ url, body: JSON.parse(body) }) }
}

describe('Meta Conversions API purchase', () => {
  it('sends one deduplicated Purchase keyed on the fbc for a Meta ad order', async () => {
    const { sent, post } = recorder()
    expect(await reportMetaPurchase(purchase(), env, post)).toBe(true)
    expect(sent).toEqual([
      {
        url: 'https://graph.facebook.com/v21.0/229101345066342/events',
        body: {
          data: [
            {
              event_name: 'Purchase',
              event_id: 'cs_test_123',
              event_time: 1764374410,
              action_source: 'website',
              event_source_url: expect.stringMatching(/\/checkout\/success$/),
              user_data: { fbc: 'fb.1.1764374400000.IwAR1x_y' },
              custom_data: { value: 350, currency: 'AUD', content_ids: ['GOC-001'], content_type: 'product' },
            },
          ],
          access_token: 'token',
        },
      },
    ])
  })

  it('sends nothing for Google clicks, untracked orders or missing credentials', async () => {
    const { sent, post } = recorder()
    expect(await reportMetaPurchase(purchase({ adClickId: 'gclid:Cj0abc' }), env, post)).toBe(false)
    expect(await reportMetaPurchase(purchase({ adClickId: undefined }), env, post)).toBe(false)
    expect(await reportMetaPurchase(purchase(), { META_PIXEL_ID: '229101345066342' }, post)).toBe(false)
    expect(sent).toEqual([])
  })

  it('swallows a failed send so fulfilment carries on', async () => {
    const failing = async () => {
      throw new Error('getaddrinfo ENOTFOUND graph.facebook.com')
    }
    await expect(reportMetaPurchase(purchase(), env, failing)).resolves.toBe(false)
  })
})
