import { formatPrice } from '@/lib/utils'
import { EmailButton, EmailFrame, Facts, Heading, HeroPiece, Subheading, Text, firstNameOf, type EmailPiece } from './email-frame'

export function CustomQuoteDepositConfirmationEmail({
  baseUrl,
  customerName,
  depositAmountCents,
  totalAmountCents,
  quoteNumber,
  photo,
  supportEmail,
}: {
  baseUrl: string
  customerName?: string | null | undefined
  depositAmountCents: number
  totalAmountCents: number
  quoteNumber: string
  photo?: EmailPiece | undefined
  supportEmail: string
}) {
  const firstName = firstNameOf(customerName)
  const balanceCents = Math.max(0, totalAmountCents - depositAmountCents)
  return (
    <EmailFrame preview={`We received your ${formatPrice(depositAmountCents)} AUD deposit for ${quoteNumber}. Work on your piece can begin.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>{firstName ? `Thank you, ${firstName}` : 'Thank you'}</Heading>
      <Text>
        We have received your <strong>{formatPrice(depositAmountCents)} AUD</strong> deposit for quote <strong>{quoteNumber}</strong>,
        so work on your piece can begin.
      </Text>
      <HeroPiece piece={photo} baseUrl={baseUrl} />
      <Facts
        rows={[
          ['Quote', quoteNumber],
          ['Quoted total', `${formatPrice(totalAmountCents)} AUD`],
          ['Deposit paid', <strong key="deposit">{formatPrice(depositAmountCents)} AUD</strong>],
          ['Balance left to pay', `${formatPrice(balanceCents)} AUD`],
        ]}
      />
      <Subheading>What happens next</Subheading>
      <Text>
        Steph will start on your piece and we will email you as it comes together.
        {balanceCents > 0 ? ' We will let you know when the balance is due.' : ''}
      </Text>
      {supportEmail ? (
        <EmailButton href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Quote ${quoteNumber}`)}`}>Email us about your piece</EmailButton>
      ) : null}
    </EmailFrame>
  )
}
