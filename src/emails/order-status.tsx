import { EmailButton, EmailFrame, Facts, Heading, PieceList, Subheading, Text, Totals, aud, firstNameOf } from './email-frame'
import type { EmailOrder } from './order-parts'

interface OrderStatusEmailProps {
  order: EmailOrder
  baseUrl: string
  supportEmail: string
}

export function OrderCancelledEmail({ order, baseUrl, supportEmail }: OrderStatusEmailProps) {
  const firstName = firstNameOf(order.customer.name)
  return (
    <EmailFrame preview={`Order ${order.orderNumber} has been cancelled and will not be sent.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>Your order has been cancelled</Heading>
      <Text>
        {firstName ? `Hi ${firstName}, we` : 'We'} have cancelled order {order.orderNumber}, so nothing will be sent. If you have
        already paid and have not had a refund, reply to this email and we will sort it out straight away.
      </Text>

      <Subheading>Cancelled pieces</Subheading>
      <PieceList pieces={order.items} baseUrl={baseUrl} />
      <Facts
        rows={[
          ['Order number', order.orderNumber],
          order.placedOn ? ['Placed', order.placedOn] : null,
          ['Order total', `${aud(order.total)} ${order.currency}`],
        ]}
      />

      <Text style={{ marginTop: '24px' }}>
        If you did not ask for this, or you would still like the piece, reply and we will help if it is still available.
      </Text>
      {baseUrl ? <EmailButton href={`${baseUrl}/store`}>Visit the shop</EmailButton> : null}
    </EmailFrame>
  )
}

interface OrderRefundedEmailProps extends OrderStatusEmailProps {
  refundAmount: number
}

export function OrderRefundedEmail({ order, baseUrl, supportEmail, refundAmount }: OrderRefundedEmailProps) {
  const firstName = firstNameOf(order.customer.name)
  const refundedTo = order.paymentMethod === 'PayPal' ? 'your PayPal account' : 'the card or account you paid with'
  return (
    <EmailFrame preview={`We have refunded ${aud(refundAmount)} for order ${order.orderNumber}.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>Your refund is on its way</Heading>
      <Text>
        {firstName ? `Hi ${firstName}, we` : 'We'} have refunded {aud(refundAmount)} for order {order.orderNumber} to {refundedTo}. Banks
        usually take 5 to 10 business days to show it.
      </Text>

      <Subheading>Refunded pieces</Subheading>
      <PieceList pieces={order.items} baseUrl={baseUrl} />
      <Totals rows={[['Order total', `${aud(order.total)} ${order.currency}`]]} total={['Refunded', `${aud(refundAmount)} ${order.currency}`]} />
      <Facts
        rows={[
          ['Order number', order.orderNumber],
          order.placedOn ? ['Placed', order.placedOn] : null,
          order.paymentMethod ? ['Paid with', order.paymentMethod] : null,
        ]}
      />
      <Text style={{ marginTop: '24px' }}>If it has not arrived after 10 business days, reply to this email and we will check it for you.</Text>
    </EmailFrame>
  )
}
