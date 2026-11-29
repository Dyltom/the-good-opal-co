import { EmailButton, EmailFrame, Heading, PieceList, Text, TextLink } from './email-frame'

export interface PieceAlertLine {
  name: string
  slug: string
  price: number
  image?: string
  meta?: string | undefined
}

interface PieceAlertEmailProps {
  heading: string
  pieces: PieceAlertLine[]
  baseUrl: string
  supportEmail: string
  unsubscribeUrl: string
}

export function PieceAlertEmail({ heading, pieces, baseUrl, supportEmail, unsubscribeUrl }: PieceAlertEmailProps) {
  return (
    <EmailFrame
      preview={`${heading}. Every piece is one of a kind.`}
      baseUrl={baseUrl}
      supportEmail={supportEmail}
      footnote={
        <>
          You asked on a sold piece at goodopalco.com to hear when a similar one is listed. Sent by The Good Opal Co, Cowra NSW
          2794, Australia. <TextLink href={unsubscribeUrl}>Unsubscribe</TextLink> and we will not email you again.
        </>
      }
    >
      <Heading>{heading}</Heading>
      <Text>
        You asked us to let you know when a piece like the one you saw came in. {pieces.length > 1 ? 'These are' : 'This one is'}{' '}
        new in the shop. Every piece is one of a kind, so once it sells it is gone.
      </Text>

      <PieceList pieces={pieces.map((piece) => ({ ...piece, href: `${baseUrl}/store/${piece.slug}` }))} baseUrl={baseUrl} />

      {pieces.length > 1 ? (
        <EmailButton href={`${baseUrl}/store?sort=newest`}>See the new pieces</EmailButton>
      ) : (
        <EmailButton href={`${baseUrl}/store/${pieces[0]?.slug ?? ''}`}>See the piece</EmailButton>
      )}
      <Text>Questions about a stone? Reply to this email and we will help.</Text>
    </EmailFrame>
  )
}
