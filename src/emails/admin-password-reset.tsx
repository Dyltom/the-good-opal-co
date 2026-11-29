import { EmailButton, EmailFrame, Heading, Text, TextLink } from './email-frame'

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
      <Text small style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
        Button not working? Paste this into your browser:
        <br />
        <TextLink href={resetUrl}>{resetUrl}</TextLink>
      </Text>
    </EmailFrame>
  )
}
