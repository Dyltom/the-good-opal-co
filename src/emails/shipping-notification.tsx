import { EmailButton, EmailFrame, Facts, Heading, HeroPiece, OrderProgress, PieceList, Subheading, Text, TextLink, firstNameOf, type EmailPiece } from './email-frame'

interface ShippingNotificationEmailProps {
  baseUrl: string
  carrier: string
  customerName: string
  orderNumber: string
  pieces: EmailPiece[]
  supportEmail: string
  trackingNumber: string
  trackingUrl: string
}

export function ShippingNotificationEmail({
  baseUrl,
  carrier,
  customerName,
  orderNumber,
  pieces,
  supportEmail,
  trackingNumber,
  trackingUrl,
}: ShippingNotificationEmailProps) {
  const firstName = firstNameOf(customerName)

  return (
    <EmailFrame preview={`Order ${orderNumber} is on its way with ${carrier}. Tracking ${trackingNumber}.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <HeroPiece piece={pieces[0]} baseUrl={baseUrl} />
      <Heading>{firstName ? `Your opal is on its way, ${firstName}.` : 'Your opal is on its way.'}</Heading>
      <Text>It is packed and has left us. Follow it with the tracking number below.</Text>
      <OrderProgress current="Shipped" />

      <Facts
        rows={[
          ['Carrier', carrier],
          ['Tracking number', <strong key="tracking">{trackingNumber}</strong>],
          ['Order number', orderNumber],
        ]}
      />
      <EmailButton href={trackingUrl}>Track your parcel</EmailButton>

      <Subheading>In this parcel</Subheading>
      <PieceList pieces={pieces} baseUrl={baseUrl} />

      <Text small style={{ marginTop: '12px' }}>
        Tracking can take a few hours to show the first scan.
        {baseUrl ? (
          <>
            {' '}You can also check on our <TextLink href={`${baseUrl}/order-tracking`}>order tracking page</TextLink> with your
            order number and email address.
          </>
        ) : null}
      </Text>
    </EmailFrame>
  )
}
