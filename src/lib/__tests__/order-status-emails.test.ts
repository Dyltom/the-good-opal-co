import { describe, expect, test, vi } from 'vitest'
import type { Order } from '@/types/payload-types'
import { recordServerError } from '@/lib/insights/record'
import { sendOrderStatusEmail } from '@/lib/order-status-emails'

vi.mock('@/lib/insights/record', () => ({ recordServerError: vi.fn() }))

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: 42,
    orderNumber: 'OPAL-TEST-42',
    source: 'stripe',
    status: 'cancelled',
    customer: { email: 'buyer@example.com', name: 'Opal Buyer' },
    shippingAddress: { line1: '1 Test Street', city: 'Sydney', country: 'AU' },
    items: [{ productId: '7', slug: 'test-opal', name: 'Test opal', price: 120, quantity: 1 }],
    subtotal: 120,
    total: 130,
    createdAt: '2026-07-12T00:00:00.000Z',
    updatedAt: '2026-07-12T00:00:00.000Z',
    ...overrides,
  }
}

function harness() {
  const send = vi.fn().mockResolvedValue({ error: null })
  const update = vi.fn().mockResolvedValue({})
  const req = { payload: { update } } as unknown as Parameters<typeof sendOrderStatusEmail>[2]
  return { send, update, req, sender: { emails: { send } } }
}

describe('order status emails', () => {
  test('a cancelled order emails the buyer once and records it', async () => {
    const { send, update, req, sender } = harness()

    await sendOrderStatusEmail(order(), { status: 'processing' }, req, sender)

    expect(send).toHaveBeenCalledTimes(1)
    expect(send.mock.calls[0]?.[0]).toMatchObject({ to: 'buyer@example.com', subject: 'Order OPAL-TEST-42 has been cancelled' })
    expect(send.mock.calls[0]?.[1]).toEqual({ idempotencyKey: 'order-cancelled/42' })
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'orders', id: 42, data: { cancellationEmailSentAt: expect.any(String) } })
    )
  })

  test('a refunded order emails the buyer with its own key and records it', async () => {
    const { send, update, req, sender } = harness()

    await sendOrderStatusEmail(order({ status: 'refunded', stripeRefundedAmount: 13000 }), { status: 'shipped' }, req, sender)

    expect(send.mock.calls[0]?.[0]).toMatchObject({ subject: 'Your refund for order OPAL-TEST-42' })
    expect(send.mock.calls[0]?.[1]).toEqual({ idempotencyKey: 'order-refunded/42' })
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: { refundEmailSentAt: expect.any(String) } }))
  })

  test('sends nothing when the status did not change, was already emailed, or the order is not a web order', async () => {
    const { send, update, req, sender } = harness()

    await sendOrderStatusEmail(order(), { status: 'cancelled' }, req, sender)
    await sendOrderStatusEmail(order({ cancellationEmailSentAt: '2026-07-13T00:00:00.000Z' }), { status: 'processing' }, req, sender)
    await sendOrderStatusEmail(order({ status: 'refunded', refundEmailSentAt: '2026-07-13T00:00:00.000Z' }), { status: 'cancelled' }, req, sender)
    await sendOrderStatusEmail(order({ source: 'woocommerce' }), { status: 'processing' }, req, sender)
    await sendOrderStatusEmail(order({ status: 'shipped' }), { status: 'processing' }, req, sender)

    expect(send).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })

  test('a rejected send leaves the order unmarked and raises an owner error alert, without throwing', async () => {
    const { send, update, req, sender } = harness()
    send.mockResolvedValueOnce({ error: { message: 'rate limited' } })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    await expect(sendOrderStatusEmail(order(), { status: 'processing' }, req, sender)).resolves.toBeUndefined()

    expect(update).not.toHaveBeenCalled()
    expect(recordServerError).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'email', reference: 'OPAL-TEST-42 cancelled email', error: new Error('rate limited') })
    )
  })
})
