import { WELCOME_OFFER, type WelcomeCode } from '@/lib/welcome-offer'
import { CodeBox, EmailButton, EmailFrame, Heading, Text, TextLink, firstNameOf, formatEmailDate } from './email-frame'

interface NewsletterWelcomeEmailProps {
  name?: string
  unsubscribeUrl: string
  shopUrl: string
  baseUrl: string
  supportEmail: string
  welcomeCode?: WelcomeCode | undefined
}

export function NewsletterWelcomeEmail({ name, unsubscribeUrl, shopUrl, baseUrl, supportEmail, welcomeCode }: NewsletterWelcomeEmailProps) {
  const firstName = firstNameOf(name)

  return (
    <EmailFrame
      preview={welcomeCode ? `Your ${WELCOME_OFFER.percentOff}% welcome code is inside.` : 'You are on the list for new opals from The Good Opal Co.'}
      baseUrl={baseUrl}
      supportEmail={supportEmail}
      footnote={
        <>
          Changed your mind? <TextLink href={unsubscribeUrl}>Unsubscribe</TextLink> and we will not email you again.
        </>
      }
    >
      <Heading>{firstName ? `Thank you, ${firstName}` : 'Thank you for joining'}</Heading>
      <Text>
        We will email you when new opals and pieces are ready, and when we run a sale. That is usually once a month, and a few times
        a month at most.
      </Text>
      {welcomeCode ? (
        <CodeBox label={`Your welcome code, ${WELCOME_OFFER.percentOff}% off one order`} code={welcomeCode.code}>
          Enter it under &quot;Add promotion code&quot; at checkout. Use it once by {formatEmailDate(welcomeCode.expiresAt.toISOString())}. It
          cannot be combined with sale prices or gift vouchers, and it does not apply to custom jewellery deposits.
        </CodeBox>
      ) : null}
      <EmailButton href={shopUrl}>See what is in the shop</EmailButton>
    </EmailFrame>
  )
}
