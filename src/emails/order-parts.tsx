import { Facts, PieceList, Totals, aud, type EmailAddress } from './email-frame'

export interface EmailOrderItem {
  name: string
  price: number
  quantity: number
  image?: string | undefined
  productId?: string | undefined
  slug?: string | undefined
  meta?: string | undefined
}

export interface EmailOrder {
  orderNumber: string
  placedOn: string
  customer: { name: string; email: string; phone?: string | undefined }
  items: EmailOrderItem[]
  subtotal: number
  shipping: number
  giftVoucher?: { code: string; amount: number } | undefined
  discount?: number | undefined
  total: number
  currency: string
  paymentMethod?: string | undefined
  shippingAddress: EmailAddress
  notes?: string | undefined
}

export function pieceCountOf(order: EmailOrder): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0)
}

export function OrderSummary({ order, baseUrl }: { order: EmailOrder; baseUrl: string }) {
  return (
    <>
      <PieceList pieces={order.items} baseUrl={baseUrl} />
      <Totals
        rows={[
          ['Subtotal', aud(order.subtotal)],
          ['Shipping', order.shipping === 0 ? 'Free' : aud(order.shipping)],
          order.giftVoucher ? [<>Gift voucher <span style={{ whiteSpace: 'nowrap' }}>{order.giftVoucher.code}</span></>, `−${aud(order.giftVoucher.amount)}`] : null,
          order.discount ? ['Welcome code', `−${aud(order.discount)}`] : null,
        ]}
        total={['Total', `${aud(order.total)} ${order.currency}`]}
      />
    </>
  )
}

export function OrderFacts({ order }: { order: EmailOrder }) {
  return (
    <Facts
      rows={[
        ['Order number', order.orderNumber],
        order.placedOn ? ['Placed', order.placedOn] : null,
        order.paymentMethod ? ['Paid with', order.paymentMethod] : null,
      ]}
    />
  )
}
