import { formatPrice } from '@/lib/utils'
import { EmailButton, EmailFrame, Facts, Heading, Text, TextLink, firstNameOf } from './email-frame'

export interface CustomQuoteEmailProps {
  baseUrl?: string
  customerName: string
  depositAmountCents: number
  quoteNumber: string
  quoteUrl: string
  revision: number
  supportEmail: string
  totalAmountCents: number
  validUntil: string
}

export function CustomQuoteEmail({
  baseUrl = '',
  customerName,
  depositAmountCents,
  quoteNumber,
  quoteUrl,
  revision,
  supportEmail,
  totalAmountCents,
  validUntil,
}: CustomQuoteEmailProps) {
  return (
    <EmailFrame preview={`Your quote for a one-of-a-kind piece is ready. It is valid until ${validUntil}.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>Your custom quote is ready</Heading>
      <Text>Hi {firstNameOf(customerName) || customerName},</Text>
      <Text>
        We&apos;ve prepared the details for your one-of-a-kind piece. Review the design, pricing, deposit and terms before deciding
        whether to accept. Custom work, including its deposit, is not eligible for change-of-mind returns.
      </Text>

      <Facts
        rows={[
          ['Quote', `${quoteNumber}${revision > 1 ? ` · Revision ${revision}` : ''}`],
          ['Quoted total', `${formatPrice(totalAmountCents)} AUD`],
          ['Deposit after acceptance', depositAmountCents > 0 ? `${formatPrice(depositAmountCents)} AUD` : 'No deposit required'],
        ]}
      />

      <EmailButton href={quoteUrl} label={`Review custom quote ${quoteNumber}`}>
        Review your quote
      </EmailButton>

      <Text small>
        Valid until <strong>{validUntil}</strong>. Opening the quote does not accept it or take payment.
      </Text>
      <Text small style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
        Button not working? Copy this secure link into your browser:
        <br />
        <TextLink href={quoteUrl}>{quoteUrl}</TextLink>
      </Text>
    </EmailFrame>
  )
}
