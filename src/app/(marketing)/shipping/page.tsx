import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Clock, Globe, ShieldCheck, Truck } from 'lucide-react'
import { Container } from '@/components/layout'
import { GiftBoxIcon } from '@/components/icons/OpalIcons'
import { MarketingShell, PageHeader, PolicyText } from '@/components/marketing'
import { formatDate, getPageContent, pageMetadata } from '@/lib/site-content'
import { BreadcrumbJsonLd } from '@/components/seo'
import {
  DELIVERY_ESTIMATE,
  EXTRA_COVER_INCLUDED,
  EXTRA_COVER_MAX,
  publishedShippingOptions,
  SHIPPING_COUNTRIES,
  SHIPPING_COUNTRY_NAMES,
  SIGNATURE_REQUIRED_OVER,
  shippingCountryList,
} from '@/lib/constants/shipping'

function audPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}
import { CHRISTMAS_DELIVERY, promotionsPending } from '@/lib/promotions'

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('shipping', '/shipping')
}

export const dynamic = 'force-dynamic'

async function ChristmasDelivery() {
  if (!promotionsPending()) return null
  await connection()
  if (new Date() >= CHRISTMAS_DELIVERY.endsAt) return null

  return (
    <section id="christmas" className="mt-10 scroll-mt-24 border-l-2 border-accent pl-4 md:mt-12">
      <h2 className="text-[1.75rem] leading-[1.1] md:text-[2rem]">Christmas delivery</h2>
      <p className="mt-3 max-w-[65ch] text-sm leading-6 text-ink-2">
        For delivery in Australia before Christmas, order by{' '}
        <strong className="font-medium text-ink">{CHRISTMAS_DELIVERY.orderBy}</strong>, or by{' '}
        <strong className="font-medium text-ink">{CHRISTMAS_DELIVERY.remoteOrderBy}</strong> for WA,
        NT and Tasmania. These dates allow for our dispatch time and Australia Post&apos;s Christmas
        lodgement dates.
      </p>
      <p className="mt-2 max-w-[65ch] text-sm leading-6 text-ink-2">
        Ordering later, or sending overseas?{' '}
        <Link
          href="/contact?subject=shipping"
          className="text-ink underline decoration-rule-2 underline-offset-4 hover:decoration-ink"
        >
          Ask us first
        </Link>{' '}
        and we will tell you what is still possible.
      </p>
    </section>
  )
}

export default async function ShippingPage() {
  const content = await getPageContent('shipping')
  return (
    <MarketingShell>
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/' },
          { name: 'Shipping', url: '/shipping' },
        ]}
      />
      <Container className="pb-sec pt-[18px] md:pt-[clamp(20px,2.4vw,36px)]">
        <PageHeader
          title={content.heading}
          description="See the current charge before payment. Every dispatched order includes tracking, and delivery estimates begin after dispatch."
        />
        {content.lastUpdated.date ? (
          <p className="mt-3 text-[13px] text-ink-3">
            Last updated: {formatDate(content.lastUpdated)}
          </p>
        ) : null}

        {content.body ? (
          <PolicyText body={content.body} className="mt-8 max-w-[70ch] border-t border-rule pt-8" />
        ) : (
          <ShippingText />
        )}
      </Container>
    </MarketingShell>
  )
}

function ShippingText() {
  return (
    <>
      <div className="mt-8 grid border-t border-rule md:grid-cols-3 md:border-b">
        <div className="border-b border-rule py-5 md:border-b-0 md:px-6 md:pb-[26px] md:pt-[22px] md:first:pl-0 md:[&:not(:first-child)]:border-l">
          <h2 className="flex items-center gap-2 text-[1.375rem] leading-[1.15]">
            <Truck aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
            Tracked delivery
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-2">
            Shipping is free within Australia. Overseas we charge Australia Post&apos;s published
            price for your destination. Every parcel is tracked.
          </p>
        </div>
        <div className="border-b border-rule py-5 md:border-b-0 md:px-6 md:pb-[26px] md:pt-[22px] md:first:pl-0 md:[&:not(:first-child)]:border-l">
          <h2 className="flex items-center gap-2 text-[1.375rem] leading-[1.15]">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
            Insured delivery
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-2">
            Within Australia, every order over ${EXTRA_COVER_INCLUDED} is insured for its value, and
            orders over ${SIGNATURE_REQUIRED_OVER} are signed for on delivery, at no charge to you.
          </p>
        </div>
        <div className="border-b border-rule py-5 md:border-b-0 md:px-6 md:pb-[26px] md:pt-[22px] md:first:pl-0 md:[&:not(:first-child)]:border-l">
          <h2 className="flex items-center gap-2 text-[1.375rem] leading-[1.15]">
            <Clock aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
            Delivery estimate
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-2">{DELIVERY_ESTIMATE}</p>
        </div>
      </div>

      <section className="mt-10 md:mt-12" aria-labelledby="shipping-prices">
        <h2 id="shipping-prices" className="text-[1.75rem] leading-[1.1] md:text-[2rem]">
          Prices per order
        </h2>
        <p className="mt-3 max-w-[65ch] text-sm leading-6 text-ink-2">
          Standard shipping is free to every address in Australia, and Express Post costs only the
          difference. Overseas prices are Australia Post&apos;s MyPost Business price for the
          smallest parcel, in AUD. You choose the service in secure checkout.
        </p>
        <table className="mt-4 w-full max-w-2xl text-left text-sm">
          <thead className="border-b border-rule text-ink-3">
            <tr>
              <th scope="col" className="py-2 pr-4 font-medium">
                Destination
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                Standard
              </th>
              <th scope="col" className="py-2 font-medium">
                Express
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule text-ink-2">
            {SHIPPING_COUNTRIES.map((country) => {
              const [standard, express] = publishedShippingOptions(country)
              return (
                <tr key={country}>
                  <th scope="row" className="py-2 pr-4 font-normal text-ink">
                    {SHIPPING_COUNTRY_NAMES[country]}
                  </th>
                  <td className="py-2 pr-4">
                    {standard ? `${standard.label}${standard.cents === 0 ? '' : ` ${audPrice(standard.cents)}`}` : null}
                  </td>
                  <td className="py-2">
                    {express ? `${express.label} ${audPrice(express.cents)}` : null}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section className="mt-10 md:mt-12" aria-labelledby="extra-cover">
        <h2 id="extra-cover" className="text-[1.75rem] leading-[1.1] md:text-[2rem]">
          Extra Cover
        </h2>
        <p className="mt-3 max-w-[65ch] text-sm leading-6 text-ink-2">
          Every order over ${EXTRA_COVER_INCLUDED} within Australia ships with Australia Post Extra
          Cover, which insures the parcel for your order&apos;s value, up to $
          {EXTRA_COVER_MAX.toLocaleString('en-AU')}, against loss or damage in transit. Orders over
          ${SIGNATURE_REQUIRED_OVER} must be signed for on delivery. We pay for the cover and the
          signature, so they cost you nothing. For an overseas
          order you want insured,{' '}
          <Link
            href="/contact?subject=shipping"
            className="text-ink underline decoration-rule-2 underline-offset-4 hover:decoration-ink"
          >
            ask us before ordering
          </Link>
          .
        </p>
      </section>

      <ChristmasDelivery />

      <div className="mt-10 grid gap-10 md:mt-[clamp(40px,4.5vw,64px)] md:grid-cols-2 md:gap-[clamp(24px,4vw,72px)]">
        <section>
          <h2 className="flex items-center gap-2.5 text-[1.75rem] leading-[1.1] md:text-[2rem]">
            <GiftBoxIcon className="h-5 w-5 shrink-0 text-accent" />
            What happens next
          </h2>
          <ol className="mt-4 max-w-[65ch] space-y-3 text-sm leading-6 text-ink-2">
            <li>
              <strong className="font-medium text-ink">1. Confirmation.</strong> You receive an
              order confirmation after payment.
            </li>
            <li>
              <strong className="font-medium text-ink">2. Preparation.</strong> In-stock pieces are
              checked and prepared for dispatch.
            </li>
            <li>
              <strong className="font-medium text-ink">3. Tracking.</strong> We send tracking
              details when the carrier accepts the parcel.
            </li>
          </ol>
        </section>
        <section>
          <h2 className="flex items-center gap-2.5 text-[1.75rem] leading-[1.1] md:text-[2rem]">
            <Globe aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" />
            International orders
          </h2>
          <p className="mt-4 max-w-[65ch] text-sm leading-6 text-ink-2">
            We ship to {shippingCountryList()}. Australia Post does not carry jewellery or precious
            stones to Japan, the United Kingdom, Canada or Hong Kong, so we cannot send there.
            Singapore needs an import permit for loose stones, so we send only jewellery to
            Singapore, not loose opals.
          </p>
          <p className="mt-3 max-w-[65ch] text-sm leading-6 text-ink-2">
            Overseas orders are charged Australia Post&apos;s published International Standard or
            International Express price. Prices and shipping are charged in AUD. Import duties,
            taxes, and local handling charges are not included in our price and remain the
            recipient’s responsibility.
          </p>
          <p className="mt-3 max-w-[65ch] text-sm leading-6 text-ink-2">
            Need a piece by a particular date?{' '}
            <Link
              href="/contact?subject=shipping"
              className="text-ink underline decoration-rule-2 underline-offset-4 hover:decoration-ink"
            >
              Ask us before ordering.
            </Link>
          </p>
        </section>
      </div>

      <p className="mt-10 max-w-[80ch] border-t border-rule pt-5 text-[13px] leading-5 text-ink-3">
        Delivery times are carrier estimates, not guarantees. Custom pieces ship when they are
        finished, on the timing in your quote. Any different charge shown in secure checkout takes
        precedence for that order.
      </p>
    </>
  )
}
