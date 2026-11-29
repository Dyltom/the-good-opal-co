import { EmailButton, EmailFrame, Heading, HeroPiece, Lines, OrderProgress, Subheading, Text, addressLines, firstNameOf } from './email-frame'
import { OrderFacts, OrderSummary, type EmailOrder } from './order-parts'

interface OrderConfirmationEmailProps {
  order: EmailOrder
  baseUrl: string
  supportEmail: string
  requiresInventoryReview?: boolean
}

export function OrderConfirmationEmail({ order, baseUrl, supportEmail, requiresInventoryReview = false }: OrderConfirmationEmailProps) {
  const firstName = firstNameOf(order.customer.name)

  return (
    <EmailFrame
      preview={
        requiresInventoryReview
          ? `Payment received for ${order.orderNumber}. We are checking your piece before it ships.`
          : `Order ${order.orderNumber} is confirmed. We will email tracking when it ships.`
      }
      baseUrl={baseUrl}
      supportEmail={supportEmail}
    >
      <HeroPiece piece={order.items[0]} baseUrl={baseUrl} />
      <Heading>{firstName ? `Thank you, ${firstName}.` : 'Thank you.'}</Heading>
      <Text>
        {requiresInventoryReview
          ? 'Your payment has gone through. Before we pack anything, we are checking that every piece is still available. We will email you if anything needs attention.'
          : 'Your order is in and your payment has gone through. We are getting it ready to send.'}
      </Text>
      <OrderProgress current="Ordered" />

      <Subheading>Your order</Subheading>
      <OrderSummary order={order} baseUrl={baseUrl} />

      <Subheading>Order details</Subheading>
      <OrderFacts order={order} />

      <Subheading>Sending to</Subheading>
      <Lines lines={[order.customer.name, ...addressLines(order.shippingAddress)]} />

      <Subheading>What happens next</Subheading>
      <Text>
        We pack each piece by hand and send it with tracking. When it leaves us, you will get an email with the tracking
        number.
      </Text>
      {baseUrl ? <EmailButton href={`${baseUrl}/order-tracking`}>Track your order</EmailButton> : null}
    </EmailFrame>
  )
}
