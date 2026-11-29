import type { Payload } from 'payload'
import { formatEmailDate } from '@/emails/email-frame'
import type { EmailOrder } from '@/emails/order-parts'
import { withEmailDetails } from '@/lib/email-images'
import type { Order } from '@/types/payload-types'

export function appBaseUrl(): string {
  return (process.env['NEXT_PUBLIC_APP_URL'] ?? '').trim().replace(/\/$/, '')
}

export function adminOrderUrl(order: Pick<Order, 'id'>): string {
  return `${appBaseUrl()}/admin/collections/orders/${order.id}`
}

export function paymentLabel(source: string, stored?: string | null): string | undefined {
  if (source === 'paypal') return 'PayPal'
  if (source === 'stripe') return stored || 'Card'
  return stored || undefined
}

export function toEmailOrder(order: Order): EmailOrder {
  const shipping = order.shipping ?? 0
  return {
    orderNumber: order.orderNumber,
    placedOn: formatEmailDate(order.orderPlacedAt ?? order.paidAt ?? order.createdAt),
    customer: {
      name: order.customer.name,
      email: order.customer.email,
      phone: order.customer.phone ?? undefined,
    },
    items: order.items.map((item) => ({
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      image: item.image ?? undefined,
      productId: item.productId,
      slug: item.slug,
    })),
    subtotal: order.subtotal,
    shipping,
    giftVoucher: order.giftVoucherCode ? { code: order.giftVoucherCode, amount: order.giftVoucherAmount ?? 0 } : undefined,
    discount: order.giftVoucherCode
      ? undefined
      : Math.max(0, Math.round((order.subtotal + shipping - order.total) * 100) / 100) || undefined,
    total: order.total,
    currency: order.currency ?? 'AUD',
    paymentMethod: paymentLabel(order.source, order.paymentMethod),
    shippingAddress: order.shippingAddress,
    notes: order.notes ?? undefined,
  }
}

export async function toEmailOrderWithCardImages(payload: Pick<Payload, 'find'>, order: Order): Promise<EmailOrder> {
  const emailOrder = toEmailOrder(order)
  return { ...emailOrder, items: await withEmailDetails(payload, emailOrder.items) }
}
