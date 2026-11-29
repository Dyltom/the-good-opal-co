import { describe, expect, it } from 'vitest'
import { buildConversionsCsv, type ConversionOrder } from '../conversions-feed'
import { adClickIdFromSearch, parseAdClickId } from '../click-id'

const now = new Date('2026-11-29T00:00:00Z')

function order(overrides: Partial<ConversionOrder> = {}): ConversionOrder {
  return {
    status: 'processing',
    adClickId: 'gclid:Cj0abc',
    paidAt: '2026-11-20T03:04:05Z',
    total: 245.5,
    currency: 'AUD',
    stripeRefundedAmount: 0,
    ...overrides,
  }
}

function rows(orders: ConversionOrder[]): string[] {
  return buildConversionsCsv(orders, now).trimEnd().split('\r\n').slice(2)
}

describe('Google Ads conversions feed', () => {
  it('starts with the time zone parameter and the click conversion header', () => {
    const [first, header] = buildConversionsCsv([], now).split('\r\n')
    expect(first).toBe('Parameters:TimeZone=Australia/Sydney')
    expect(header).toBe(
      'Google Click ID,GBRAID,WBRAID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency'
    )
  })

  it('reports a paid order at Sydney local time with its value in dollars', () => {
    expect(rows([order()])).toEqual(['Cj0abc,,,Purchase (server),2026-11-20 14:04:05,245.50,AUD'])
  })

  it('uses standard time outside daylight saving', () => {
    expect(rows([order({ paidAt: '2026-09-15T23:30:00Z' })])[0]).toContain('2026-09-16 09:30:00')
  })

  it('puts gbraid and wbraid ids in their own columns', () => {
    expect(rows([order({ adClickId: 'gbraid:0AAA' }), order({ adClickId: 'wbraid:CkB' })])).toEqual([
      ',0AAA,,Purchase (server),2026-11-20 14:04:05,245.50,AUD',
      ',,CkB,Purchase (server),2026-11-20 14:04:05,245.50,AUD',
    ])
  })

  it('subtracts partial refunds and drops fully refunded orders', () => {
    expect(rows([order({ total: 100, stripeRefundedAmount: 2550 })])[0]).toContain(',74.50,AUD')
    expect(rows([order({ total: 100, stripeRefundedAmount: 10000 })])).toEqual([])
  })

  it('reports only completed sales', () => {
    const statuses = ['processing', 'shipped', 'delivered', 'pending', 'cancelled', 'refunded', 'disputed']
    expect(rows(statuses.map((status) => order({ status })))).toHaveLength(3)
  })

  it('skips orders without a valid click id or older than 90 days', () => {
    expect(
      rows([
        order({ adClickId: null }),
        order({ adClickId: 'fbclid:abc' }),
        order({ adClickId: 'gclid:has,comma' }),
        order({ paidAt: '2026-08-30T00:00:00Z' }),
        order({ paidAt: null }),
      ])
    ).toEqual([])
  })
})

describe('ad click id capture', () => {
  it('reads the first Google click id from a landing URL', () => {
    expect(adClickIdFromSearch('?utm_source=x&gbraid=0AAA')).toEqual({ type: 'gbraid', id: '0AAA' })
    expect(adClickIdFromSearch('?gclid=')).toBeNull()
  })

  it('rejects cookie values that are not a known type and safe id', () => {
    expect(parseAdClickId('gclid:Cj0_ab-c')).toEqual({ type: 'gclid', id: 'Cj0_ab-c' })
    expect(parseAdClickId('gclid:a"b')).toBeNull()
    expect(parseAdClickId('gclid')).toBeNull()
  })
})
