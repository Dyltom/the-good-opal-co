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
      <Heading>{firstName ? `Thanks for writing, ${firstName}.` : 'Thanks for writing.'}</Heading>
      <Text>We have received your enquiry. We will read it properly and reply to this address by email.</Text>
      <Facts
        rows={[
          ['Reference', reference],
          ['Topic', topic],
        ]}
      />
      <div style={{ marginTop: '24px' }}>
        <Quote>{message}</Quote>
      </div>
      {baseUrl ? (
        <Text small>
          While you wait, these may help: <TextLink href={`${baseUrl}/faq`}>questions and answers</TextLink>,{' '}
          <TextLink href={`${baseUrl}/shipping`}>shipping</TextLink> and <TextLink href={`${baseUrl}/returns`}>returns</TextLink>.
        </Text>
      ) : null}
    </EmailFrame>
  )
}
