import { formatPrice } from '@/lib/utils'
import { EmailButton, EmailFrame, Facts, Heading, HeroPiece, LinkFallback, Text, firstNameOf, type EmailPiece } from './email-frame'

export interface CustomQuoteEmailProps {
  baseUrl?: string
  customerName: string
  depositAmountCents: number
  photo?: EmailPiece | undefined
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
  photo,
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
        We have prepared the details for your one-of-a-kind piece. Review the design, pricing, deposit and terms before deciding
        whether to accept. Custom work, including its deposit, is not eligible for change-of-mind returns.
      </Text>
      <HeroPiece piece={photo} baseUrl={baseUrl} />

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
        Valid until <strong>{validUntil}</strong>. Have a look whenever you like: nothing is accepted or charged until you choose to go ahead.
      </Text>
      <LinkFallback href={quoteUrl} />
    </EmailFrame>
  )
}
