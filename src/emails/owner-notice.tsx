import type { ReactNode } from 'react'
import { EmailButton, EmailFrame, Facts, Heading, Quote, Text } from './email-frame'

interface OwnerNoticeEmailProps {
  preview: string
  heading: string
  paragraphs: ReactNode[]
  facts: (readonly [string, ReactNode] | null | false | undefined)[]
  message?: string | null | undefined
  action?: { href: string; label: string } | undefined
  baseUrl: string
}

export function OwnerNoticeEmail({ preview, heading, paragraphs, facts, message, action, baseUrl }: OwnerNoticeEmailProps) {
  return (
    <EmailFrame preview={preview} baseUrl={baseUrl} supportEmail="" forOwner>
      <Heading>{heading}</Heading>
      {paragraphs.map((paragraph, index) => (
        <Text key={index}>{paragraph}</Text>
      ))}
      {message ? <Quote>{message}</Quote> : null}
      {action ? <EmailButton href={action.href}>{action.label}</EmailButton> : null}
      <Facts rows={facts} />
    </EmailFrame>
  )
}
