import { describe, expect, test } from 'vitest'
import { calculateCheckoutPricing, dollarsToCents } from '../checkout-pricing'
import { shippingOptions } from '@/lib/constants/shipping'

const prices = (country: Parameters<typeof shippingOptions>[0], subtotal: number) =>
  shippingOptions(country, subtotal).map(({ label, cents }) => [label, cents])

describe('Australia Post shipping options', () => {
  test('ships free by Parcel Post within Australia, with Express Post costing only the difference', () => {
    expect(prices('AU', 100)).toEqual([
      ['Free Parcel Post', 0],
      ['Express Post', 300],
    ])
  })

  test('labels Australian orders over $100 as insured and over $500 as signed for, without charging for either', () => {
    expect(prices('AU', 150)).toEqual([
      ['Free Parcel Post, insured for $150', 0],
      ['Express Post, insured for $150', 300],
    ])
    expect(prices('AU', 650)).toEqual([
      ['Free Parcel Post, insured for $650 with signature', 0],
      ['Express Post, insured for $650 with signature', 300],
    ])
  })

  test('caps Extra Cover at $5,000 and still charges nothing for standard', () => {
    expect(prices('AU', 6000)).toContainEqual(['Free Parcel Post, insured for $5,000 with signature', 0])
  })

  test('charges each overseas zone its published standard and express price', () => {
    expect(prices('NZ', 100)).toEqual([['International Standard', 1790], ['International Express', 3490]])
    expect(prices('SG', 100)).toEqual([['International Standard', 2060], ['International Express', 3760]])
    expect(prices('US', 100)).toEqual([['International Standard', 2305], ['International Express', 4005]])
  })

  test('charges overseas postage on large orders too', () => {
    expect(prices('US', 5000)).toEqual([['International Standard', 2305], ['International Express', 4005]])
  })
})

describe('checkout pricing', () => {
  test('charges nothing for standard shipping in Australia at any order value', () => {
    for (const price of [20, 250, 600, 6000]) {
      const pricing = calculateCheckoutPricing([{ price, quantity: 1 }])
      expect(pricing.shippingCents).toBe(0)
      expect(pricing.totalCents).toBe(price * 100)
    }
  })

  test('charges only the $3 difference for Express Post in Australia, even when insured', () => {
    for (const price of [80, 650]) {
      const pricing = calculateCheckoutPricing([{ price, quantity: 1 }], 'AU', 'express')
      expect(pricing.shippingCents).toBe(300)
      expect(pricing.shippingOptions[0]?.label).toMatch(/^Express Post/)
    }
  })

  test('prices shipping for the chosen country', () => {
    const pricing = calculateCheckoutPricing([{ price: 100, quantity: 1 }], 'US')

    expect(pricing.shippingCents).toBe(2305)
    expect(pricing.total).toBe(123.05)
  })

  test('does not charge shipping on a deposit-only cart', () => {
    const pricing = calculateCheckoutPricing([{ price: 50, quantity: 2, deposit: true }], 'NZ')

    expect(pricing.shippingOptions).toEqual([expect.objectContaining({ cents: 0 })])
    expect(pricing.total).toBe(100)
  })

  test('insures only the shipped pieces, not deposits', () => {
    const pricing = calculateCheckoutPricing([
      { price: 100, quantity: 1 },
      { price: 450, quantity: 1, deposit: true },
    ])

    expect(pricing.subtotal).toBe(550)
    expect(pricing.shippingOptions[0]?.label).toBe('Free Parcel Post')
  })

  test('converts dollar amounts to Stripe cents', () => {
    expect(dollarsToCents(15)).toBe(1500)
    expect(dollarsToCents(12.345)).toBe(1235)
  })
})
