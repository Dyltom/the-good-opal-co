import { EmailButton, EmailFrame, Heading, PieceList, Text, TextLink, emailSerif } from './email-frame'

export interface ReviewRequestPiece {
  name: string
  slug?: string | null
  image?: string | null
  meta?: string | undefined
}

interface ReviewRequestEmailProps {
  firstName: string
  orderNumber: string
  pieces: ReviewRequestPiece[]
  baseUrl: string
  supportEmail: string
  unsubscribeUrl: string
}

export function reviewReplyHref(supportEmail: string, orderNumber: string): string {
  return `mailto:${supportEmail}?subject=${encodeURIComponent(`About my order ${orderNumber}`)}`
}

export function ReviewRequestEmail({ firstName, orderNumber, pieces, baseUrl, supportEmail, unsubscribeUrl }: ReviewRequestEmailProps) {
  return (
    <EmailFrame
      preview="Your opal should have reached you by now. I would love to hear how it arrived."
      baseUrl={baseUrl}
      supportEmail={supportEmail}
      footnote={
        <>
          You are getting this because you bought from goodopalco.com (order {orderNumber}). Sent by The Good Opal Co, Cowra NSW
          2794, Australia. <TextLink href={unsubscribeUrl}>Unsubscribe</TextLink> and we will not email you again.
        </>
      }
    >
      <Heading>How did your opal arrive?</Heading>
      <Text>
        {firstName ? `Hi ${firstName}, thank you` : 'Thank you'} for buying from The Good Opal Co. Your order should have reached you
        by now, and I would love to know how it arrived and how you are finding it.
      </Text>

      <PieceList
        pieces={pieces.map((piece) => ({
          name: piece.name,
          image: piece.image,
          meta: piece.meta,
          href: piece.slug ? `${baseUrl}/store/${piece.slug}` : undefined,
        }))}
        baseUrl={baseUrl}
      />

      <Text style={{ marginTop: '12px' }}>
        If you have a moment, reply with a few words, and a photo if you like. I read every reply myself.
      </Text>
      <EmailButton href={reviewReplyHref(supportEmail, orderNumber)}>Reply to Steph</EmailButton>
      <Text>
        If you are happy for me to share your words on the site, I will only use your first name and last initial. If something
        is not right with your piece, reply and let me know.
      </Text>
      <Text style={{ fontFamily: emailSerif, fontSize: '20px', fontStyle: 'italic' }}>Steph</Text>
    </EmailFrame>
  )
}
