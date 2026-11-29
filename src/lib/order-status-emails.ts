import type { ReactElement } from 'react'
import type { PayloadRequest } from 'payload'
import { Resend } from 'resend'
import { OrderCancelledEmail, OrderRefundedEmail } from '@/emails/order-status'
import { appBaseUrl, toEmailOrderWithCardImages } from '@/lib/orders/order-email'
import type { Order } from '@/types/payload-types'

export interface OrderStatusEmailSender {
  emails: {
    send(
      message: { from: string; to: string; replyTo?: string | undefined; subject: string; react: ReactElement },
      options: { idempotencyKey: string }
    ): Promise<{ error: { message: string } | null }>
  }
}

type StatusEmailRequest = Pick<PayloadRequest, 'payload'>

function dueStatusEmail(order: Order, previous: Pick<Order, 'status'> | undefined): 'cancelled' | 'refunded' | null {
  if (order.source !== 'stripe' && order.source !== 'paypal') return null
  if (!previous?.status || previous.status === order.status) return null
  if (order.status === 'cancelled' && !order.cancellationEmailSentAt) return 'cancelled'
  if (order.status === 'refunded' && !order.refundEmailSentAt) return 'refunded'
  return null
}

function refundedAmount(order: Order): number {
  return order.stripeRefundedAmount ? order.stripeRefundedAmount / 100 : order.total
}

async function statusMessage(order: Order, status: 'cancelled' | 'refunded', req: StatusEmailRequest) {
  const props = { order: await toEmailOrderWithCardImages(req.payload, order), baseUrl: appBaseUrl(), supportEmail: process.env['CONTACT_EMAIL'] ?? '' }
  return status === 'cancelled'
    ? {
        subject: `Order ${order.orderNumber} has been cancelled`,
        react: OrderCancelledEmail(props) as ReactElement,
        idempotencyKey: `order-cancelled/${order.id}`,
        sentAtField: 'cancellationEmailSentAt' as const,
      }
    : {
        subject: `Your refund for order ${order.orderNumber}`,
        react: OrderRefundedEmail({ ...props, refundAmount: refundedAmount(order) }) as ReactElement,
        idempotencyKey: `order-refunded/${order.id}`,
        sentAtField: 'refundEmailSentAt' as const,
      }
}

export async function sendOrderStatusEmail(
  order: Order,
  previous: Pick<Order, 'status'> | undefined,
  req: StatusEmailRequest,
  sender: OrderStatusEmailSender = new Resend(process.env['RESEND_API_KEY'] ?? '')
): Promise<void> {
  const status = dueStatusEmail(order, previous)
  if (!status) return
  const { subject, react, idempotencyKey, sentAtField } = await statusMessage(order, status, req)
  try {
    const { error } = await sender.emails.send(
      {
        from: process.env['EMAIL_FROM'] ?? '',
        to: order.customer.email,
        replyTo: process.env['CONTACT_EMAIL'] || undefined,
        subject,
        react,
      },
      { idempotencyKey }
    )
    if (error) throw new Error(error.message)
    await req.payload.update({
      collection: 'orders',
      id: order.id,
      data: { [sentAtField]: new Date().toISOString() },
      req,
    })
  } catch (error) {
    console.error(`Order ${status} email failed for ${order.orderNumber}:`, error)
    const { recordServerError } = await import('@/lib/insights/record')
    await recordServerError({ kind: 'email', path: '/admin/collections/orders', error, reference: `${order.orderNumber} ${status} email` })
  }
}
