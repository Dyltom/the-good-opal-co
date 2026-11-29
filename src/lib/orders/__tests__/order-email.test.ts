import { describe, expect, it } from 'vitest'
import { paymentLabel } from '../order-email'

describe('payment method shown to customers', () => {
  it('shows Card for Stripe orders instead of the processor name', () => {
    expect(paymentLabel('stripe')).toBe('Card')
    expect(paymentLabel('stripe', null)).toBe('Card')
  })

  it('shows the stored card brand when the order has one', () => {
    expect(paymentLabel('stripe', 'Visa')).toBe('Visa')
  })

  it('shows PayPal for PayPal orders', () => {
    expect(paymentLabel('paypal', 'PayPal')).toBe('PayPal')
  })
})
