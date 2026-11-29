import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Container } from '@/components/layout'
import { EditableHeading, MarketingShell } from '@/components/marketing'
import {
  BezelRingIcon,
  CraftBenchIcon,
  GiftBoxIcon,
  GranulatedHaloRingIcon,
  LoupeInspectIcon,
  OpalCabochonIcon,
} from '@/components/icons/OpalIcons'
import { Button } from '@/components/ui/button'
import { OpalLightShowcase } from '@/components/education/OpalLightShowcase'
import { JewellerQuotes } from '@/components/sections/JewellerQuotes'
import { ClosingBand } from '@/components/sections/ClosingBand'
import { getPageContent, pageMetadata } from '@/lib/site-content'

const SIGNATURE_RINGS = [
  {
    id: 'gemini',
    name: 'Gemini',
    setting: 'Low oxidized bezel',
    detail: 'Clean oval rub-over frame on a comfortable hand-forged band.',
    image: '/images/products/20210819_101941.jpg',
    Icon: BezelRingIcon,
  },
  {
    id: 'coral',
    name: 'Coral',
    setting: 'Stepped sculptural bezel',
    detail: 'Cushion silhouette with a bold stepped wall and chunky comfort shank.',
    image: '/images/products/20210819_101746.jpg',
    Icon: BezelRingIcon,
  },
  {
    id: 'sun-moon',
    name: 'Sun & Moon',
    setting: 'Molten granulated halo',
    detail: 'Hand-fused silver granules framing an elongated oval cabochon.',
    image: '/images/products/20210819_102749.jpg',
    Icon: GranulatedHaloRingIcon,
  },
  {
    id: 'aurora',
    name: 'Aurora',
    setting: 'Organic granulated crown',
    detail: 'Sculpted pear or freeform bezel encircled by molten beads.',
    image: '/images/products/20210819_102625-1.jpg',
    Icon: GranulatedHaloRingIcon,
  },
] as const

const STEP_ICONS = [OpalCabochonIcon, LoupeInspectIcon, CraftBenchIcon, GiftBoxIcon] as const

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('services', '/services')
}

export const dynamic = 'force-dynamic'

export default async function ServicesPage() {
  const content = await getPageContent('services')
  return (
    <MarketingShell>
      <Container>
        <header className="grid items-center gap-[18px] pt-[18px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:gap-[clamp(20px,3vw,56px)] md:pt-[clamp(20px,2.4vw,36px)]">
          <div>
            <h1 className="max-w-[12ch] text-[2.375rem] leading-[0.98] tracking-[-0.025em] md:text-[clamp(2.5rem,4.6vw,4.75rem)]">
              <EditableHeading heading={content.heroHeading} />
            </h1>
            <p className="mt-3 max-w-[50ch] text-[15px] leading-[1.6] text-ink-2 md:mt-5 md:text-base">
              {content.heroText}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 md:mt-6">
              <Button asChild>
                <Link href="/services/design">
                  <BezelRingIcon className="h-4 w-4" />
                  Design a ring in 3D <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/contact?subject=custom-design">Start with an enquiry</Link>
              </Button>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden bg-plinth md:aspect-auto md:h-[clamp(260px,27vw,400px)]">
            <Image
              src={content.heroImage.src}
              alt={content.heroImage.alt}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
        </header>

        <section
          aria-labelledby="signature-rings-heading"
          className="border-t border-rule-2 pt-10 mt-12 md:mt-16 md:pt-12"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-accent">
                <GranulatedHaloRingIcon className="h-4 w-4" />
                3D Studio Silhouettes
              </p>
              <h2
                id="signature-rings-heading"
                className="mt-1.5 font-serif text-[clamp(1.625rem,2.6vw,2.5rem)] leading-[1.08] tracking-[-0.02em]"
              >
                Start from a signature setting
              </h2>
            </div>
            <p className="max-w-[44ch] text-sm leading-6 text-ink-2">
              Open any photographed studio ring directly in the 3D builder to pair it with an
              in-stock Australian opal and compare metals.
            </p>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {SIGNATURE_RINGS.map(({ id, name, setting, detail, image, Icon }) => (
              <Link
                key={id}
                href={`/services/design?y=${id}`}
                className="group flex flex-col text-ink no-underline"
              >
                <div className="relative aspect-square overflow-hidden rounded-sm bg-plinth">
                  <Image
                    src={image}
                    alt={`${name} Australian opal ring`}
                    fill
                    sizes="(max-width: 768px) 48vw, 24vw"
                    className="object-cover transition-transform duration-700 ease-gallery group-hover:scale-[1.04]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-rule bg-bg/95 text-ink shadow-md"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <h3 className="font-serif text-xl leading-tight">{name}</h3>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-ink-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-ink"
                  />
                </div>
                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-accent">
                  {setting}
                </p>
                <p className="mt-1 text-xs leading-5 text-ink-2">{detail}</p>
              </Link>
            ))}
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="process-heading"
          className="grid gap-6 pt-14 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-[clamp(20px,3vw,56px)] md:pt-[clamp(48px,5.5vw,84px)]"
        >
          <h2
            id="process-heading"
            className="max-w-[16ch] text-[clamp(1.875rem,3.2vw,3.125rem)] leading-[1.04] tracking-[-0.02em]"
          >
            <EditableHeading heading={content.processHeading} />
          </h2>
          <ol className="border-t border-rule-2">
            {content.steps.map((step, index) => {
              const StepIcon = STEP_ICONS[index % STEP_ICONS.length]!
              return (
                <li
                  key={`${index}-${step.title}`}
                  className="grid gap-1.5 border-b border-rule py-4 sm:grid-cols-[3rem_minmax(0,0.75fr)_minmax(0,1.25fr)] sm:gap-5 sm:py-5"
                >
                  <span className="flex items-center gap-1.5 pt-1 text-[13px] tabular-nums text-ink-3">
                    <StepIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="text-[1.375rem] leading-[1.15]">{step.title}</h3>
                  <p className="max-w-[58ch] text-sm leading-6 text-ink-2">{step.copy}</p>
                </li>
              )
            })}
          </ol>
        </section>

        <OpalLightShowcase />

        <div className="pt-14 md:pt-[clamp(48px,5.5vw,84px)]">
          <JewellerQuotes quotes={content.quotes} />
        </div>
      </Container>

      <ClosingBand
        id="start-heading"
        heading={<EditableHeading heading={content.closingHeading} />}
        line={content.closingText}
        image={content.closingImage}
        action={{ href: '/services/design', label: 'Open the 3D designer' }}
      />
    </MarketingShell>
  )
}
