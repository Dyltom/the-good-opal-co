import { formatPrice } from '@/lib/utils'
import { EmailFrame, Facts, Heading, Text } from './email-frame'

export function CustomQuoteDepositConfirmationEmail({
  baseUrl,
  depositAmountCents,
  quoteNumber,
  supportEmail,
}: {
  baseUrl: string
  depositAmountCents: number
  quoteNumber: string
  supportEmail: string
}) {
  return (
    <EmailFrame preview={`We received your ${formatPrice(depositAmountCents)} deposit for ${quoteNumber}. Work on your piece can begin.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>Your deposit is confirmed</Heading>
      <Text>
        Thank you. Your accepted quote and payment are safely recorded, and we&apos;ll contact you with the next update on your
        piece.
      </Text>
      <Facts
        rows={[
          ['Quote', quoteNumber],
          ['Deposit received', <strong key="deposit">{formatPrice(depositAmountCents)} AUD</strong>],
        ]}
      />
    </EmailFrame>
  )
}
