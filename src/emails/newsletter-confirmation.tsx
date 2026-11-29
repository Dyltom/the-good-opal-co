import { EmailButton, EmailFrame, Heading, Text } from './email-frame'

interface NewsletterConfirmationEmailProps {
  confirmationUrl: string
  email: string
  baseUrl: string
  supportEmail: string
}

export function NewsletterConfirmationEmail({ confirmationUrl, email, baseUrl, supportEmail }: NewsletterConfirmationEmailProps) {
  return (
    <EmailFrame preview="One click to confirm, and you will hear about new opals first." baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>One click and you are on the list.</Heading>
      <Text>Confirm that {email} should get our emails about new opals, new pieces and sales.</Text>
      <EmailButton href={confirmationUrl}>Confirm my email</EmailButton>
      <Text small>The link works for 24 hours. If you did not sign up, ignore this email and you will not hear from us.</Text>
      <Text small style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
        If the button does not work, paste this into your browser: {confirmationUrl}
      </Text>
    </EmailFrame>
  )
}
