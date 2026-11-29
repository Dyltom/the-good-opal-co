import { EmailButton, EmailFrame, Heading, Lines, Subheading, Text, TextLink, addressLines, aud, emailColors, emailSans } from './email-frame'
import { OrderFacts, OrderSummary, pieceCountOf, type EmailOrder } from './order-parts'

interface OwnerOrderEmailProps {
  order: EmailOrder
  adminUrl: string
  baseUrl: string
  requiresInventoryReview: boolean
  labelAttached: boolean
}

export function OwnerOrderEmail({ order, adminUrl, baseUrl, requiresInventoryReview, labelAttached }: OwnerOrderEmailProps) {
  const pieceCount = pieceCountOf(order)
  return (
    <EmailFrame
      preview={`${order.customer.name} paid ${aud(order.total)} for ${pieceCount === 1 ? order.items[0]?.name ?? '1 piece' : `${pieceCount} pieces`}.`}
      baseUrl={baseUrl}
      supportEmail=""
      forOwner
    >
      {requiresInventoryReview ? (
        <p className="gop-alert" style={{ border: `1px solid ${emailColors.alert}`, borderRadius: '2px', color: emailColors.alert, fontFamily: emailSans, fontSize: '15px', fontWeight: 600, lineHeight: 1.5, margin: '0 0 24px', padding: '12px 16px' }}>
          Inventory review required: check stock before packing this order.
        </p>
      ) : null}
      <Heading>New order, {aud(order.total)}</Heading>
      <Text>
        {order.customer.name} ordered {pieceCount === 1 ? 'one piece' : `${pieceCount} pieces`}
        {order.placedOn ? ` on ${order.placedOn}` : ''}.
      </Text>
      <EmailButton href={adminUrl}>Open the order</EmailButton>

      <OrderSummary order={order} baseUrl={baseUrl} />

      <Subheading>Customer</Subheading>
      <Text>
        {order.customer.name}
        <br />
        <TextLink href={`mailto:${order.customer.email}`}>{order.customer.email}</TextLink>
        {order.customer.phone ? (
          <>
            <br />
            <TextLink href={`tel:${order.customer.phone.replace(/\s+/g, '')}`}>{order.customer.phone}</TextLink>
          </>
        ) : null}
      </Text>
      <Text small>Reply to this email to write to them.</Text>

      <Subheading>Ship to</Subheading>
      <Lines lines={[order.customer.name, ...addressLines(order.shippingAddress)]} />

      {order.notes ? (
        <>
          <Subheading>Notes</Subheading>
          <Text style={{ whiteSpace: 'pre-line' }}>{order.notes}</Text>
        </>
      ) : null}

      {labelAttached ? (
        <>
          <Subheading>Australia Post label</Subheading>
          <Text>In MyPost Business go to Send, then Import, upload the attached file, then pay and print.</Text>
          <Text>Then paste the tracking number into the order and save. The order is marked shipped and the buyer is emailed.</Text>
        </>
      ) : null}

      <Subheading>Order details</Subheading>
      <OrderFacts order={order} />
    </EmailFrame>
  )
}
