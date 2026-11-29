import { ACCEPTED_PAYMENT_METHODS } from '@/lib/constants/payment'
import { EXTRA_COVER_INCLUDED, SIGNATURE_REQUIRED_OVER } from '@/lib/constants/shipping'
import { EmailButton, EmailFrame, Heading, PieceList, Subheading, Text, TextLink } from './email-frame'

export interface SavedBagLine {
  name: string
  slug: string
  quantity: number
  price: number
  image?: string
  meta?: string | undefined
}

interface SavedBagEmailProps {
  lines: SavedBagLine[]
  baseUrl: string
  supportEmail: string
  unsubscribeUrl?: string
}

const paymentMethods = `${ACCEPTED_PAYMENT_METHODS.slice(0, -1).join(', ')} or ${ACCEPTED_PAYMENT_METHODS.at(-1)}`

export function SavedBagEmail({ lines, baseUrl, supportEmail, unsubscribeUrl }: SavedBagEmailProps) {
  return (
    <EmailFrame
      preview={unsubscribeUrl ? 'The pieces you left in your bag are still here, for now.' : 'The pieces you saved at The Good Opal Co.'}
      baseUrl={baseUrl}
      supportEmail={supportEmail}
      footnote={
        unsubscribeUrl ? (
          <>
            You ticked the box at checkout on goodopalco.com asking for a reminder about your bag and for new pieces and offers.
            Sent by The Good Opal Co, Cowra NSW 2794, Australia. <TextLink href={unsubscribeUrl}>Unsubscribe</TextLink> and we
            will not email you again.
          </>
        ) : (
          'You asked us to email this bag from goodopalco.com. We have not added you to any mailing list.'
        )
      }
    >
      <Heading>{unsubscribeUrl ? 'Still thinking it over?' : 'The pieces you saved'}</Heading>
      <Text>
        {unsubscribeUrl
          ? 'You left these in your bag, and they were still available when we sent this. '
          : 'Here is your bag, ready for when you are. '}
        Pieces are not held until you pay, and most are one of a kind.
      </Text>

      <PieceList
        pieces={lines.map((line) => ({ ...line, href: `${baseUrl}/store/${line.slug}` }))}
        baseUrl={baseUrl}
      />

      <EmailButton href={`${baseUrl}/cart`}>Return to your bag</EmailButton>
      <Text small>
        On another device, tap a piece above to add it to your bag again.
      </Text>

      <Subheading>When you are ready</Subheading>
      <Text>Pay with {paymentMethods}.</Text>
      <Text>Tracked Australia Post delivery. AU orders over ${EXTRA_COVER_INCLUDED} are insured, and over ${SIGNATURE_REQUIRED_OVER} signed for.</Text>
      <Text>
        Read our <TextLink href={`${baseUrl}/returns`}>returns policy</TextLink> before you buy. Questions about a stone? Reply to
        this email and we will help.
      </Text>
    </EmailFrame>
  )
}
