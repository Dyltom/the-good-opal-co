import { EmailFrame, Facts, Heading, Quote, Text, TextLink, firstNameOf } from './email-frame'

interface ContactAcknowledgementEmailProps {
  name: string
  reference: string
  topic: string
  message: string
  baseUrl: string
  supportEmail: string
}

export function ContactAcknowledgementEmail({ name, reference, topic, message, baseUrl, supportEmail }: ContactAcknowledgementEmailProps) {
  const firstName = firstNameOf(name)
  return (
    <EmailFrame preview={`We have your message (${reference}) and will reply by email.`} baseUrl={baseUrl} supportEmail={supportEmail}>
      <Heading>{firstName ? `Thank you for writing, ${firstName}` : 'Thank you for writing'}</Heading>
      <Text>Your message is with us, and one of us will write back to you personally at this address.</Text>
      <Facts
        rows={[
          ['Reference', reference],
          ['Topic', topic],
        ]}
      />
      <Text small style={{ margin: '24px 0 10px' }}>What you sent us</Text>
      <Quote>{message}</Quote>
      {baseUrl ? (
        <Text small>
          While you wait, these may help: <TextLink href={`${baseUrl}/faq`}>questions and answers</TextLink>,{' '}
          <TextLink href={`${baseUrl}/shipping`}>shipping</TextLink> and <TextLink href={`${baseUrl}/returns`}>returns</TextLink>.
        </Text>
      ) : null}
    </EmailFrame>
  )
}
