import { CodeBox, EmailButton, EmailFrame, Facts, Heading, Quote, Subheading, Text, aud, firstNameOf, formatEmailDate } from './email-frame'

interface GiftVoucherEmailProps {
  code: string
  amount: number
  expiresAt: string
  recipientName?: string
  fromName?: string
  message?: string
  baseUrl: string
  supportEmail: string
}

export function GiftVoucherEmail({ code, amount, expiresAt, recipientName, fromName, message, baseUrl, supportEmail }: GiftVoucherEmailProps) {
  const firstName = firstNameOf(recipientName)
  return (
    <EmailFrame
      preview={`${fromName ? `${fromName} sent you` : 'Here is'} a ${aud(amount)} gift voucher for natural Australian opal.`}
      baseUrl={baseUrl}
      supportEmail={supportEmail}
    >
      <Heading>{firstName ? `${firstName}, you have a gift.` : 'You have a gift.'}</Heading>
      <Text>
        {fromName ? `${fromName} has sent you` : 'Here is'} a {aud(amount)} gift voucher for The Good Opal Co, to spend on natural
        Australian opals and opal jewellery.
      </Text>
      {message ? <Quote>{message}</Quote> : null}

      <CodeBox label="Your voucher code" code={code}>
        Worth {aud(amount)} AUD. Use it by {formatEmailDate(expiresAt)}.
      </CodeBox>

      {baseUrl ? <EmailButton href={`${baseUrl}/store`}>Choose your piece</EmailButton> : null}

      <Subheading>How to use it</Subheading>
      <Text>Add the pieces you love to your bag, enter the code under Gift voucher, then check out.</Text>
      <Text>
        If your order costs less than the voucher, the rest stays on the code for next time. If it costs more, pay the difference
        at checkout.
      </Text>
    </EmailFrame>
  )
}

interface GiftVoucherPurchaseEmailProps {
  purchaserName: string
  amount: number
  expiresAt: string
  sentTo: string
  recipientName?: string
  baseUrl: string
  supportEmail: string
}

export function GiftVoucherPurchaseEmail({ purchaserName, amount, expiresAt, sentTo, recipientName, baseUrl, supportEmail }: GiftVoucherPurchaseEmailProps) {
  const firstName = firstNameOf(purchaserName)
  return (
    <EmailFrame preview={`Your ${aud(amount)} gift voucher is on its way to ${recipientName || sentTo}.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>{firstName ? `Thank you, ${firstName}.` : 'Thank you.'}</Heading>
      <Text>Your gift voucher has been emailed. Here are the details for your records.</Text>
      <Facts
        rows={[
          ['Value', `${aud(amount)} AUD`],
          ['Sent to', recipientName ? `${recipientName}, ${sentTo}` : sentTo],
          ['Valid until', formatEmailDate(expiresAt)],
        ]}
      />
      <Text style={{ marginTop: '20px' }}>If it does not arrive, or the code is ever lost, reply to this email and we will resend it.</Text>
    </EmailFrame>
  )
}
