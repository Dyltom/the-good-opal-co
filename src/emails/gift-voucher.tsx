import {
  EmailButton,
  EmailFrame,
  Facts,
  Heading,
  Quote,
  Subheading,
  Text,
  aud,
  emailColors,
  emailMono,
  emailSans,
  emailSerif,
  firstNameOf,
  formatEmailDate,
} from './email-frame'

const voucherPhotoPath = '/images/studio/opal-macro-coober-pedy.jpg'

interface VoucherCardProps {
  amount: number
  expiresAt: string
  baseUrl: string
  code?: string | undefined
  forName?: string | undefined
}

export function VoucherCard({ amount, expiresAt, baseUrl, code, forName }: VoucherCardProps) {
  const label = { color: emailColors.muted, fontFamily: emailSans, fontSize: '11px', letterSpacing: '0.14em', lineHeight: 1.4, margin: 0, textTransform: 'uppercase' } as const
  const small = { color: emailColors.muted, fontFamily: emailSans, fontSize: '13px', lineHeight: 1.5, margin: 0 } as const
  return (
    <table border={0} cellPadding={0} cellSpacing={0} role="presentation" width="100%" style={{ margin: '8px 0 28px' }}>
      <tbody>
        <tr>
          {baseUrl ? (
            <td className="gop-plinth gop-voucher-photo" width="160" style={{ backgroundColor: emailColors.plinth, verticalAlign: 'top', width: '160px' }}>
              <img
                className="gop-voucher-photo"
                src={`${baseUrl}${voucherPhotoPath}`}
                alt=""
                width="160"
                style={{ display: 'block', height: 'auto', width: '160px' }}
              />
            </td>
          ) : null}
          <td className="gop-plinth gop-voucher-text" style={{ backgroundColor: emailColors.plinth, padding: '22px 24px', verticalAlign: 'middle' }}>
            <p className="gop-muted" style={label}>
              Gift voucher
            </p>
            <p className="gop-ink gop-voucher-amount" style={{ color: emailColors.ink, fontFamily: emailSerif, fontSize: '44px', lineHeight: 1.1, margin: '6px 0 4px' }}>
              {aud(amount)}
            </p>
            <p className="gop-ink" style={{ color: emailColors.ink, fontFamily: emailSerif, fontSize: '17px', fontStyle: 'italic', lineHeight: 1.4, margin: '0 0 14px' }}>
              {forName ? `For ${forName}` : 'The Good Opal Co'}
            </p>
            {code ? (
              <p className="gop-ink" style={{ color: emailColors.ink, fontFamily: emailMono, fontSize: '19px', fontWeight: 700, letterSpacing: '0.08em', lineHeight: 1.3, margin: '0 0 6px', overflowWrap: 'anywhere' }}>
                {code}
              </p>
            ) : null}
            <p className="gop-muted" style={small}>
              Valid until {formatEmailDate(expiresAt)}
            </p>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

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
      <Heading>{firstName ? `${firstName}, you have a gift` : 'You have a gift'}</Heading>
      <Text>
        {fromName ? (
          <>
            <strong>{fromName}</strong> has sent you
          </>
        ) : (
          'Here is'
        )}{' '}
        a {aud(amount)} gift voucher for The Good Opal Co, to spend on natural Australian opals and opal jewellery.
      </Text>
      {message ? <Quote>{message}</Quote> : null}

      <VoucherCard amount={amount} expiresAt={expiresAt} baseUrl={baseUrl} code={code} />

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
  recipientName?: string | undefined
  message?: string | undefined
  paidWith?: string | undefined
  paidOn: string
  reference: string
  baseUrl: string
  supportEmail: string
}

export function GiftVoucherPurchaseEmail({
  purchaserName,
  amount,
  expiresAt,
  sentTo,
  recipientName,
  message,
  paidWith,
  paidOn,
  reference,
  baseUrl,
  supportEmail,
}: GiftVoucherPurchaseEmailProps) {
  const firstName = firstNameOf(purchaserName)
  return (
    <EmailFrame preview={`Your ${aud(amount)} gift voucher is on its way to ${recipientName || sentTo}.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>{firstName ? `Thank you, ${firstName}` : 'Thank you'}</Heading>
      <Text>
        Your gift voucher is on its way to <strong>{recipientName || sentTo}</strong>. Here is your receipt.
      </Text>

      <VoucherCard amount={amount} expiresAt={expiresAt} baseUrl={baseUrl} forName={firstNameOf(recipientName) || undefined} />

      {message ? (
        <>
          <Text small style={{ margin: '0 0 10px' }}>Your message</Text>
          <Quote>{message}</Quote>
        </>
      ) : null}

      <Subheading>Receipt</Subheading>
      <Facts
        rows={[
          ['Receipt number', reference],
          paidOn ? ['Paid on', paidOn] : null,
          paidWith ? ['Paid with', paidWith] : null,
          ['Sent to', recipientName ? `${recipientName}, ${sentTo}` : sentTo],
          ['Amount paid', <strong key="paid">{aud(amount)} AUD</strong>],
        ]}
      />
      <Text style={{ marginTop: '20px' }}>If it does not arrive, or the code is ever lost, reply to this email and we will resend it.</Text>
    </EmailFrame>
  )
}
