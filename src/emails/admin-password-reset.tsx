import { EmailButton, EmailFrame, Heading, LinkFallback, Text } from './email-frame'

interface AdminPasswordResetEmailProps {
  resetUrl: string
  baseUrl: string
}

export function AdminPasswordResetEmail({ resetUrl, baseUrl }: AdminPasswordResetEmailProps) {
  return (
    <EmailFrame preview="Use this link to choose a new password for the shop admin." baseUrl={baseUrl} supportEmail="" forOwner>
      <Heading>Reset your admin password</Heading>
      <Text>Someone asked to reset the password for your Good Opal Co admin account. Choose a new one with the button below.</Text>
      <EmailButton href={resetUrl}>Choose a new password</EmailButton>
      <Text small>The link works for one hour. If you did not ask for this, ignore this email and your password stays the same.</Text>
      <LinkFallback href={resetUrl} />
    </EmailFrame>
  )
}
