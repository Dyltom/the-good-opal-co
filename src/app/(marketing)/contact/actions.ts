'use server'

import type { ReactElement } from 'react'
import { Resend } from 'resend'
import { z } from 'zod'
import { inquiryLabels } from './contact-intent'
import { contactSchema } from './schema'
import { checkRateLimit, getRequestIdentifier } from '@/lib/rate-limit'
import { getPayload } from '@/lib/payload'
import {
  describeRingConfig,
  ringConfigSchema,
  ringConfigToSearchParams,
} from '@/components/custom-builder/config'
import type { RingConfig } from '@/components/custom-builder/config'
import { ContactAcknowledgementEmail } from '@/emails/contact-acknowledgement'
import { OwnerNoticeEmail } from '@/emails/owner-notice'
import { contactCustomerMutation } from '@/lib/contact-customer'
import { newEnquiryReference } from '@/lib/enquiry-reference'
import { recordServerError } from '@/lib/insights/record'
import { scrubErrorMessage } from '@/lib/scrub-error'
import type { Enquiry } from '@/types/payload-types'

export type ContactActionResult =
  | { success: true; reference: string; confirmationDelayed?: boolean }
  | { success: false; error: string }

function parseDesignConfiguration(value?: string): RingConfig | undefined {
  if (!value) return undefined

  try {
    const parsed = ringConfigSchema.safeParse(JSON.parse(value))
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown email delivery error'
}

export async function sendContactEmail(data: unknown): Promise<ContactActionResult> {
  try {
    const validated = contactSchema.parse(data)
    const [senderAllowed, addressAllowed] = await Promise.all([
      checkRateLimit({
        scope: 'contact',
        identifier: await getRequestIdentifier(validated.email),
        limit: 5,
        windowSeconds: 60 * 60,
      }),
      checkRateLimit({
        scope: 'contact-ip',
        identifier: await getRequestIdentifier(),
        limit: 10,
        windowSeconds: 60 * 60,
      }),
    ])
    const allowed = senderAllowed && addressAllowed
    if (!allowed) {
      return { success: false, error: 'Too many messages. Please try again later.' }
    }

    const inquiryLabel = inquiryLabels[validated.inquiryType]
    const designConfiguration = parseDesignConfiguration(validated.designConfiguration)
    if (
      validated.designConfiguration &&
      (!designConfiguration || validated.inquiryType !== 'custom-design')
    ) {
      return {
        success: false,
        error: 'The custom design details are invalid. Please reopen the builder and try again.',
      }
    }
    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? '').replace(/\/$/, '')
    const reference = newEnquiryReference()
    const payload = await getPayload()
    const transactionID = await payload.db.beginTransaction()
    if (transactionID === null) throw new Error('Database transactions are required for enquiries')
    const req = { transactionID }
    let enquiry: Enquiry

    try {
      enquiry = await payload.create({
        collection: 'enquiries',
        req,
        data: {
          reference,
          type: validated.inquiryType,
          status: 'new',
          name: validated.name,
          email: validated.email,
          phone: validated.phone,
          orderNumber: validated.orderNumber,
          product: validated.product,
          budget: validated.budget,
          timeline: validated.timeline,
          message: validated.message,
          designConfiguration,
          source: designConfiguration ? 'custom-builder' : 'website-contact',
          submittedAt: new Date().toISOString(),
        },
      })

      const customerResult = await payload.find({
        collection: 'customers',
        where: { email: { equals: validated.email.toLowerCase() } },
        limit: 1,
        req,
      })
      const existingCustomer = customerResult.docs[0]
      const customerMutation = contactCustomerMutation(validated, existingCustomer)

      if (customerMutation.kind === 'create') {
        await payload.create({ collection: 'customers', data: customerMutation.data, req })
      } else if (existingCustomer) {
        await payload.update({
          collection: 'customers',
          id: existingCustomer.id,
          data: customerMutation.data,
          req,
        })
      }

      await payload.db.commitTransaction(transactionID)
    } catch (persistenceError) {
      await payload.db.rollbackTransaction(transactionID)
      throw persistenceError
    }

    let ownerEmailSentAt: string | undefined
    let customerEmailSentAt: string | undefined
    const deliveryErrors: string[] = []

    let supportError: { message: string } | null = null
    try {
      const result = await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: process.env['EMAIL_FROM'] ?? 'The Good Opal Co <onboarding@resend.dev>',
        to: process.env.CONTACT_EMAIL || 'thegoodopalco@gmail.com',
        replyTo: validated.email,
        subject: `[${reference}] ${inquiryLabel}`,
        react: OwnerNoticeEmail({
          preview: `${validated.name}: ${validated.message.slice(0, 120)}`,
          heading: `${inquiryLabel} from ${validated.name}`,
          paragraphs: ['A new enquiry came in through the website. Reply to this email to answer them directly.'],
          facts: [
            ['Name', validated.name],
            ['Email', validated.email],
            validated.phone ? ['Phone', validated.phone] : null,
            ['Topic', inquiryLabel],
            ['Reference', reference],
            validated.orderNumber ? ['Order number', validated.orderNumber] : null,
            validated.product ? ['Product or piece', validated.product] : null,
            validated.budget ? ['Budget', validated.budget] : null,
            validated.timeline ? ['Timeline', validated.timeline] : null,
            designConfiguration ? ['Ring design', describeRingConfig(designConfiguration)] : null,
          ],
          message: validated.message,
          action: designConfiguration
            ? { href: `${baseUrl}/services/design?${ringConfigToSearchParams(designConfiguration)}`, label: 'Open the design' }
            : { href: `${baseUrl}/admin/collections/enquiries/${enquiry.id}`, label: 'Open the enquiry' },
          baseUrl,
        }) as ReactElement,
      })
      supportError = result.error
    } catch (emailError) {
      supportError = { message: errorMessage(emailError) }
    }

    if (supportError) {
      console.error(`Owner email failed for ${reference}: ${scrubErrorMessage(supportError.message)}`)
      deliveryErrors.push(`Owner email: ${supportError.message}`)
    } else {
      ownerEmailSentAt = new Date().toISOString()
    }

    let customerError: { message: string } | null = null
    try {
      const result = await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: process.env['EMAIL_FROM'] ?? 'The Good Opal Co <onboarding@resend.dev>',
        to: validated.email,
        subject: `${reference}: We received your enquiry`,
        react: ContactAcknowledgementEmail({
          name: validated.name,
          reference,
          topic: inquiryLabel,
          message: validated.message,
          baseUrl,
          supportEmail: process.env.CONTACT_EMAIL || 'thegoodopalco@gmail.com',
        }) as ReactElement,
      })
      customerError = result.error
    } catch (emailError) {
      customerError = { message: errorMessage(emailError) }
    }

    if (customerError) {
      console.error(`Customer email failed for ${reference}: ${scrubErrorMessage(customerError.message)}`)
      deliveryErrors.push(`Customer email: ${customerError.message}`)
    } else {
      customerEmailSentAt = new Date().toISOString()
    }

    try {
      await payload.update({
        collection: 'enquiries',
        id: enquiry.id,
        data: {
          ownerEmailSentAt,
          customerEmailSentAt,
          emailDeliveryError: deliveryErrors.length > 0 ? deliveryErrors.join('\n') : undefined,
        },
      })
    } catch (updateError) {
      console.error(`Email delivery state not saved for ${reference}: ${scrubErrorMessage(updateError)}`)
    }

    return {
      success: true,
      reference,
      confirmationDelayed: deliveryErrors.length > 0 || undefined,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: 'Invalid form data. Please check your input.',
      }
    }

    console.error(`Contact form failed: ${scrubErrorMessage(error)}`)
    await recordServerError({ kind: 'action', path: '/contact', error })

    return {
      success: false,
      error: 'An unexpected error occurred. Please try again later.',
    }
  }
}
