import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { ReactElement } from 'react'
import { AdminPasswordResetEmail } from '@/emails/admin-password-reset'
import { ContactAcknowledgementEmail } from '@/emails/contact-acknowledgement'
import { CustomQuoteEmail } from '@/emails/custom-quote'
import { CustomQuoteDepositConfirmationEmail } from '@/emails/custom-quote-deposit-confirmation'
import { GiftVoucherEmail, GiftVoucherPurchaseEmail } from '@/emails/gift-voucher'
import { NewsletterConfirmationEmail } from '@/emails/newsletter-confirmation'
import { NewsletterWelcomeEmail } from '@/emails/newsletter-welcome'
import { OrderConfirmationEmail } from '@/emails/order-confirmation'
import { OrderCancelledEmail, OrderRefundedEmail } from '@/emails/order-status'
import { OwnerNoticeEmail } from '@/emails/owner-notice'
import { OwnerOrderEmail } from '@/emails/owner-order'
import { PieceAlertEmail } from '@/emails/piece-alert'
import { renderEmailHtml } from '@/emails/render-email-html'
import { ReviewRequestEmail } from '@/emails/review-request'
import { SavedBagEmail } from '@/emails/saved-bag'
import { ShippingNotificationEmail } from '@/emails/shipping-notification'
import { ownerQuoteEmail } from '@/lib/custom-quotes/owner-notification'
import { ownerVoucherEmail, voucherReceiptNumber } from '@/lib/gift-voucher-email'
import { adminOrderUrl, paymentLabel, toEmailOrder } from '@/lib/orders/order-email'
import { paypalAlertMessage } from '@/lib/paypal-checkout'
import type { PayPalOrder } from '@/lib/paypal'
import type { CustomQuote, Enquiry, GiftVoucher, Order } from '@/types/payload-types'

const baseUrl = 'https://goodopalco.com'
process.env['NEXT_PUBLIC_APP_URL'] = baseUrl
const supportEmail = 'thegoodopalco@gmail.com'
const photo = (file: string) => `${baseUrl}/api/media/file/${file.replace(/\.jpg$/, '-768x1024.jpg')}`
const unsubscribeUrl = `${baseUrl}/api/newsletter/unsubscribe?token=preview`

const sunAndMoon = { productId: '101', slug: 'sun-and-moon-ring-1', meta: 'Crystal opal · Lightning Ridge', name: 'Crystal Opal Ring – Sun and Moon Ring', price: 350, quantity: 1, image: photo('studio-wp-5079-20210819_101835.jpg') }
const gemini = { productId: '102', slug: 'gemini-ring-1', meta: 'Black crystal opal · Lightning Ridge', name: 'Crystal Black Opal Ring – Gemini Ring', price: 300, quantity: 1, image: photo('studio-wp-5076-20210819_102300.jpg') }
const studs = { productId: '103', slug: 'crystalopal-earrings-bouquet-studs', meta: 'Crystal opal · Coober Pedy', name: 'Crystal Opal Earrings – Bouquet studs', price: 250, quantity: 2, image: photo('studio-wp-5679-IMG_5903.jpg') }
const parcel = { productId: '104', slug: 'queensland-boulder-opal-parcel', meta: 'Boulder opal · Queensland · 5.4 ct', name: 'Queensland Boulder Opal Parcel 5.40 cts', price: 150, quantity: 1, image: photo('studio-wp-5352-20211104_232926.jpg') }

const order: Order = {
  id: 1287,
  orderNumber: 'OPAL-MI3K2Q-7F2C9A01',
  source: 'stripe',
  status: 'processing',
  customer: { email: 'olivia.hart@example.com', name: 'Olivia Hart', phone: '0412 345 678' },
  shippingAddress: { line1: '14 Wattle Grove', line2: 'Unit 3', city: 'Orange', state: 'NSW', postalCode: '2800', country: 'AU' },
  items: [sunAndMoon, studs, parcel],
  subtotal: 1000,
  shipping: 13.2,
  total: 963.2,
  giftVoucherCode: 'GOP-8KQ2-TW4M',
  giftVoucherAmount: 50,
  stripeSessionId: 'cs_preview',
  stripeRefundedAmount: 96320,
  notes: 'Gift for my sister, please leave the price off.',
  orderPlacedAt: '2026-11-28T03:12:00.000Z',
  createdAt: '2026-11-28T03:12:00.000Z',
  updatedAt: '2026-11-28T03:12:00.000Z',
}
const emailOrder = { ...toEmailOrder(order), items: [sunAndMoon, studs, parcel] }

const enquiry: Enquiry = {
  id: 77,
  reference: 'GOP-ENQ-4821',
  type: 'custom-design',
  status: 'quoted',
  name: 'Hannah Nguyen',
  email: 'hannah.nguyen@example.com',
  message: 'Engagement ring with a black opal',
  source: 'custom-builder',
  submittedAt: '2026-11-20T00:00:00.000Z',
  createdAt: '2026-11-20T00:00:00.000Z',
  updatedAt: '2026-11-20T00:00:00.000Z',
}

const quote: CustomQuote = {
  id: 31,
  quoteNumber: 'Q-2026-0031',
  quoteSeriesId: 'series-31',
  revision: 2,
  enquiry,
  customerEmail: enquiry.email,
  status: 'accepted',
  amountCents: 245000,
  depositAmountCents: 73500,
  amountPaidCents: 73500,
  currency: 'AUD',
  validUntil: '2026-12-20T00:00:00.000Z',
  terms: 'Preview terms',
  depositStatus: 'paid',
  linkVersion: 1,
  deliveryStatus: 'sent',
  createdAt: '2026-11-21T00:00:00.000Z',
  updatedAt: '2026-11-21T00:00:00.000Z',
}

const voucher: GiftVoucher = {
  id: 58,
  code: 'GOP-8KQ2-TW4M',
  status: 'active',
  source: 'purchase',
  initialValue: 150,
  balance: 150,
  expiresAt: '2029-11-28T00:00:00.000Z',
  purchaserName: 'James Hart',
  purchaserEmail: 'james.hart@example.com',
  recipientName: 'Olivia Hart',
  recipientEmail: 'olivia.hart@example.com',
  message: 'Happy birthday, Liv. Pick something that sparkles like you do.',
  createdAt: '2026-11-28T00:00:00.000Z',
  updatedAt: '2026-11-28T00:00:00.000Z',
}

const quotePhoto = { name: 'Lightning Ridge Black Opal 1.85 cts', image: photo('studio-wp-5352-20211104_232926.jpg') }

const paypalOrder: PayPalOrder = {
  id: '5TY05013RG002845M',
  status: 'COMPLETED',
  create_time: '2026-11-28T03:10:00Z',
  payer: { email_address: 'olivia.hart@example.com' },
  purchase_units: [
    {
      amount: { currency_code: 'AUD', value: '363.20' },
      payments: { captures: [{ id: '2GG279541U471931P', status: 'COMPLETED', amount: { currency_code: 'AUD', value: '363.20' }, create_time: '2026-11-28T03:12:00Z' }] },
    },
  ],
}
const paypalAlert = paypalAlertMessage(
  paypalOrder.id,
  'unfulfilled',
  [
    `PayPal order ${paypalOrder.id}: was paid but the order could not be recorded`,
    '',
    'The shopper was told their payment was received and that we will email them. Check the payment in the PayPal business account, then create or fix the order in admin.',
  ],
  paypalOrder
)

const emails: Record<string, ReactElement> = {
  'order-confirmation': OrderConfirmationEmail({ order: emailOrder, baseUrl, supportEmail }) as ReactElement,
  'order-confirmation-review': OrderConfirmationEmail({ order: emailOrder, baseUrl, supportEmail, requiresInventoryReview: true }) as ReactElement,
  'shipping-notification': ShippingNotificationEmail({
    baseUrl,
    carrier: 'Australia Post',
    customerName: order.customer.name,
    orderNumber: order.orderNumber,
    pieces: emailOrder.items.map(({ name, image, quantity, meta }) => ({ name, image, quantity, meta })),
    supportEmail,
    trackingNumber: '33XYZ5012345601000935',
    trackingUrl: 'https://auspost.com.au/mypost/track/details/33XYZ5012345601000935',
  }) as ReactElement,
  'order-cancelled': OrderCancelledEmail({ order: emailOrder, baseUrl, supportEmail }) as ReactElement,
  'order-refunded': OrderRefundedEmail({ order: emailOrder, baseUrl, supportEmail, refundAmount: 963.2 }) as ReactElement,
  'review-request': ReviewRequestEmail({ firstName: 'Olivia', orderNumber: order.orderNumber, pieces: [sunAndMoon, studs], baseUrl, supportEmail, unsubscribeUrl }) as ReactElement,
  'cart-reminder': SavedBagEmail({ lines: [gemini, studs], baseUrl, supportEmail, unsubscribeUrl }) as ReactElement,
  'email-my-bag': SavedBagEmail({ lines: [gemini, studs], baseUrl, supportEmail }) as ReactElement,
  'piece-alert': PieceAlertEmail({ heading: 'New this week', pieces: [gemini, sunAndMoon], baseUrl, supportEmail, unsubscribeUrl }) as ReactElement,
  'gift-voucher': GiftVoucherEmail({ code: voucher.code, amount: 150, expiresAt: voucher.expiresAt, recipientName: 'Olivia Hart', fromName: 'James Hart', message: voucher.message ?? '', baseUrl, supportEmail }) as ReactElement,
  'gift-voucher-purchase': GiftVoucherPurchaseEmail({ purchaserName: 'James Hart', amount: 150, expiresAt: voucher.expiresAt, sentTo: 'olivia.hart@example.com', recipientName: 'Olivia Hart', message: voucher.message ?? undefined, paidWith: paymentLabel('stripe'), paidOn: '28 November 2026', reference: voucherReceiptNumber(voucher), baseUrl, supportEmail }) as ReactElement,
  'newsletter-confirmation': NewsletterConfirmationEmail({ confirmationUrl: `${baseUrl}/newsletter/confirm?token=preview`, email: 'olivia.hart@example.com', baseUrl, supportEmail }) as ReactElement,
  'newsletter-welcome': NewsletterWelcomeEmail({ name: 'Olivia', unsubscribeUrl, shopUrl: `${baseUrl}/store`, baseUrl, supportEmail, welcomeCode: { code: 'WELCOME-7KQ2', expiresAt: new Date('2026-12-28T00:00:00.000Z') } }) as ReactElement,
  'custom-quote': CustomQuoteEmail({ baseUrl, customerName: enquiry.name, depositAmountCents: 73500, quoteNumber: quote.quoteNumber, quoteUrl: `${baseUrl}/quote/${quote.quoteNumber}?token=preview`, revision: 2, photo: quotePhoto, supportEmail, totalAmountCents: 245000, validUntil: '20 December 2026' }) as ReactElement,
  'custom-quote-deposit': CustomQuoteDepositConfirmationEmail({ baseUrl, customerName: enquiry.name, depositAmountCents: 73500, totalAmountCents: 245000, quoteNumber: quote.quoteNumber, photo: quotePhoto, supportEmail }) as ReactElement,
  'contact-acknowledgement': ContactAcknowledgementEmail({ name: 'Hannah Nguyen', reference: 'GOP-ENQ-4821', topic: 'Custom design', message: 'Hi Steph, I would love an engagement ring with a black opal from Lightning Ridge, set in yellow gold. My budget is around $2,500.', baseUrl, supportEmail }) as ReactElement,
  'owner-order': OwnerOrderEmail({ order: emailOrder, adminUrl: adminOrderUrl(order), baseUrl, requiresInventoryReview: false, labelAttached: true }) as ReactElement,
  'owner-order-review': OwnerOrderEmail({ order: emailOrder, adminUrl: adminOrderUrl(order), baseUrl, requiresInventoryReview: true, labelAttached: false }) as ReactElement,
  'owner-gift-voucher': ownerVoucherEmail(voucher),
  'owner-quote-accepted': ownerQuoteEmail(quote, 'accepted', quotePhoto),
  'owner-quote-deposit': ownerQuoteEmail(quote, 'deposit-paid', quotePhoto),
  'owner-paypal-alert': paypalAlert.react,
  'owner-contact': OwnerNoticeEmail({
    preview: 'Hannah Nguyen: Hi Steph, I would love an engagement ring with a black opal…',
    heading: 'New enquiry, Hannah Nguyen',
    paragraphs: ['A new enquiry came in through the website. Reply to this email to answer them directly.'],
    facts: [
      ['Name', 'Hannah Nguyen'],
      ['Email', 'hannah.nguyen@example.com'],
      ['Phone', '0400 111 222'],
      ['Topic', 'Custom design'],
      ['Reference', 'GOP-ENQ-4821'],
      ['Budget', '$2,000 to $3,000'],
      ['Ring design', 'Oval black opal, yellow gold, halo setting, size N'],
    ],
    message: 'Hi Steph, I would love an engagement ring with a black opal from Lightning Ridge, set in yellow gold. My budget is around $2,500.',
    action: { href: `${baseUrl}/services/design?stone=oval`, label: 'Open the design' },
    baseUrl,
  }) as ReactElement,
  'admin-password-reset': AdminPasswordResetEmail({ resetUrl: `${baseUrl}/admin/reset/3f9c2a7e1b5d4c8f9a0e6b2d7c1f4a8e`, baseUrl }) as ReactElement,
}

const views = [
  { name: 'desktop', width: 600, colorScheme: 'light', invert: false },
  { name: 'phone', width: 390, colorScheme: 'light', invert: false },
  { name: 'phone-dark', width: 390, colorScheme: 'dark', invert: false },
  { name: 'phone-gmail-dark', width: 390, colorScheme: 'light', invert: true },
] as const

const gmailForcedDark = 'html { filter: invert(1) hue-rotate(180deg); background: #fff; } img { filter: invert(1) hue-rotate(180deg); }'

async function screenshot(outDir: string, names: string[]): Promise<void> {
  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch(process.env['CHROME_PATH'] ? { executablePath: process.env['CHROME_PATH'] } : {})
  try {
    for (const view of views) {
      const page = await browser.newPage({ viewport: { width: view.width, height: 800 }, colorScheme: view.colorScheme, deviceScaleFactor: 2 })
      for (const name of names) {
        await page.goto(`file://${join(outDir, `${name}.html`)}`, { waitUntil: 'networkidle' })
        if (view.invert) await page.addStyleTag({ content: gmailForcedDark })
        await page.screenshot({ path: join(outDir, 'screenshots', `${name}.${view.name}.png`), fullPage: true })
      }
      await page.close()
    }
  } finally {
    await browser.close()
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const outDir = resolve(args.find((arg) => !arg.startsWith('--')) ?? join(tmpdir(), 'email-preview'))
  await mkdir(join(outDir, 'screenshots'), { recursive: true })
  for (const [name, email] of Object.entries(emails)) {
    await writeFile(join(outDir, `${name}.html`), await renderEmailHtml(email))
  }
  if (args.includes('--screenshots')) await screenshot(outDir, Object.keys(emails))
  console.log(`${Object.keys(emails).length} emails written to ${outDir}`)
}

await main()
