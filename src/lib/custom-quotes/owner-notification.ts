import type { ReactElement } from 'react'
import { Resend } from 'resend'
import { HeroPiece, type EmailPiece } from '@/emails/email-frame'
import { OwnerNoticeEmail } from '@/emails/owner-notice'
import { appBaseUrl } from '@/lib/orders/order-email'
import { getPayload } from '@/lib/payload'
import { formatPrice } from '@/lib/utils'
import type { CustomQuote } from '@/types/payload-types'
import { quoteOpalPhoto } from './quote-photo'

export type OwnerQuoteEvent = 'accepted' | 'deposit-paid'

function quoteAdminUrl(quote: CustomQuote): string {
  return `${appBaseUrl()}/admin/collections/custom-quotes/${quote.id}`
}

function ownerQuoteEmailText(quote: CustomQuote, event: OwnerQuoteEvent): string {
  const enquiry = typeof quote.enquiry === 'object' ? quote.enquiry : null
  const adminUrl = quoteAdminUrl(quote)
  const deposit =
    event === 'deposit-paid'
      ? `Deposit paid: ${formatPrice(quote.amountPaidCents ?? quote.depositAmountCents)}`
      : quote.depositAmountCents > 0
        ? `Deposit due: ${formatPrice(quote.depositAmountCents)}`
        : 'No deposit required'
  return [
    event === 'accepted'
      ? `${quote.customerEmail} accepted quote ${quote.quoteNumber}.`
      : `The deposit for quote ${quote.quoteNumber} has been paid.`,
    '',
    `Quote total: ${formatPrice(quote.amountCents)}`,
    deposit,
    '',
    'Customer:',
    ...(enquiry ? [enquiry.name] : []),
    quote.customerEmail,
    ...(enquiry ? [`Enquiry ${enquiry.reference}`] : []),
    '',
    `Open the quote: ${adminUrl}`,
  ].join('\n')
}

function aud(cents: number): string {
  return `${formatPrice(cents)} AUD`
}

export function ownerQuoteEmail(quote: CustomQuote, event: OwnerQuoteEvent, photo?: EmailPiece): ReactElement {
  const enquiry = typeof quote.enquiry === 'object' ? quote.enquiry : null
  const customer = enquiry?.name || quote.customerEmail
  const deposit = event === 'deposit-paid' ? quote.amountPaidCents ?? quote.depositAmountCents : quote.depositAmountCents
  return OwnerNoticeEmail({
    preview:
      event === 'accepted'
        ? `${customer} accepted ${quote.quoteNumber} for ${formatPrice(quote.amountCents)}.`
        : `${customer} paid the ${formatPrice(deposit)} deposit on ${quote.quoteNumber}.`,
    heading: event === 'accepted' ? `Quote accepted, ${formatPrice(quote.amountCents)}` : `Quote deposit paid, ${formatPrice(deposit)}`,
    paragraphs: [
      event === 'accepted'
        ? `${customer} accepted quote ${quote.quoteNumber}.${quote.depositAmountCents > 0 ? ' Their deposit is due next.' : ''}`
        : `${customer} has paid the deposit for quote ${quote.quoteNumber}. Work on the piece can begin.`,
    ],
    facts: [
      ['Quote', quote.quoteNumber],
      ['Quote total', aud(quote.amountCents)],
      event === 'deposit-paid'
        ? ['Deposit paid', aud(deposit)]
        : ['Deposit due', quote.depositAmountCents > 0 ? aud(quote.depositAmountCents) : 'No deposit required'],
      enquiry ? ['Customer', enquiry.name] : null,
      ['Email', quote.customerEmail],
      enquiry ? ['Enquiry', enquiry.reference] : null,
    ],
    action: { href: quoteAdminUrl(quote), label: 'Open the quote' },
    baseUrl: appBaseUrl(),
    children: photo ? HeroPiece({ piece: photo, baseUrl: appBaseUrl() }) : undefined,
  }) as ReactElement
}

export async function notifyOwnerOfQuoteEvent(
  quoteId: number,
  event: OwnerQuoteEvent
): Promise<void> {
  try {
    const payload = await getPayload()
    const quote = await payload.findByID({
      collection: 'custom-quotes',
      id: quoteId,
      overrideAccess: true,
      depth: 1,
    })
    const { error } = await new Resend(process.env['RESEND_API_KEY'] ?? '').emails.send(
      {
        from: process.env['EMAIL_FROM'] ?? '',
        to: process.env['CONTACT_EMAIL'] ?? '',
        replyTo: quote.customerEmail,
        subject: `${event === 'accepted' ? 'Quote accepted' : 'Deposit paid'} - ${quote.quoteNumber}`,
        text: ownerQuoteEmailText(quote, event),
        react: ownerQuoteEmail(quote, event, await quoteOpalPhoto(payload, typeof quote.enquiry === 'object' ? quote.enquiry : null)),
      },
      { idempotencyKey: `owner-quote-${event}/${quote.id}` }
    )
    if (error) throw new Error(error.message)
  } catch (error) {
    console.error(`Owner quote ${event} email failed:`, error)
  }
}
