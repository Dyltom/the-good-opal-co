'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { AustralianOriginIcon } from '@/components/icons/OpalIcons'
import { cn } from '@/lib/utils'

interface OpalField {
  id: string
  name: string
  region: string
  opalType: string
  bodyTone: string
  x: number
  y: number
  labelX: number
  labelY: number
  labelAnchor: 'start' | 'end' | 'middle'
  swatches: readonly string[]
  description: string
  geology: string
  storeHref: string
}

const OPAL_FIELDS: readonly OpalField[] = [
  {
    id: 'lightning-ridge',
    name: 'Lightning Ridge',
    region: 'North-west New South Wales',
    opalType: 'Black & dark nobby opal',
    bodyTone: 'N1 – N4 (Dark to jet black potch)',
    x: 277,
    y: 168,
    labelX: 287,
    labelY: 171,
    labelAnchor: 'start',
    swatches: ['#09131d', '#0f4c81', '#16a085', '#d9534f'],
    description:
      'World-renowned for natural solid black opal. A deep dark potch backing acts like a velvet curtain, making electric blues, emerald greens, and rare crimson flashes glow in ordinary daylight.',
    geology: 'Formed in ancient Cretaceous riverbeds as rounded "nobby" nodules and narrow seam bands.',
    storeHref: '/store?search=lightning+ridge',
  },
  {
    id: 'coober-pedy',
    name: 'Coober Pedy',
    region: 'Far-north South Australia',
    opalType: 'White & crystal seam opal',
    bodyTone: 'N7 – N9 (Translucent to milky)',
    x: 204,
    y: 170,
    labelX: 193,
    labelY: 173,
    labelAnchor: 'end',
    swatches: ['#ece9e1', '#5ad2c8', '#5fa4e6', '#f2a472'],
    description:
      'Produces luminous pastel-to-vivid seam opal and crystal stones that light up from within. Ideal for bright, airy rings that catch movement from every angle.',
    geology: 'Silica-rich groundwater slowly settled into horizontal fractures beneath the arid Stuart Range.',
    storeHref: '/store?search=coober+pedy',
  },
  {
    id: 'mintabie',
    name: 'Mintabie & Andamooka',
    region: 'South Australia',
    opalType: 'Crystal & semi-black opal',
    bodyTone: 'N5 – N7 (Warm grey to clear crystal)',
    x: 186,
    y: 147,
    labelX: 176,
    labelY: 143,
    labelAnchor: 'end',
    swatches: ['#4a5258', '#2bb59b', '#7b87e8', '#e5b352'],
    description:
      'Prized by cutters for exceptionally hard sandstone host rock and deep crystal clarity. Stones often reveal layered, three-dimensional rolling flash.',
    geology: 'Deposited inside dense Palaeozoic sandstone beds across remote northern South Australia.',
    storeHref: '/store?search=crystal',
  },
  {
    id: 'queensland-boulder',
    name: 'Queensland Boulder',
    region: 'Winton · Quilpie · Yowah, QLD',
    opalType: 'Solid ironstone boulder opal',
    bodyTone: 'N1 – N4 (Natural ironstone backing)',
    x: 268,
    y: 121,
    labelX: 258,
    labelY: 113,
    labelAnchor: 'end',
    swatches: ['#432a1d', '#0d88b0', '#2cc4a0', '#b56e2d'],
    description:
      'Thin veins of precious opal bonded naturally to dark chocolate ironstone. Every stone is cut freeform to follow the earth’s own contour—no two silhouettes ever repeat.',
    geology: 'Precipitated inside cracks and cavities of weathered ironstone boulders across western Queensland.',
    storeHref: '/store?search=boulder',
  },
] as const

export function AustralianOpalFieldsMap() {
  const [activeId, setActiveId] = useState<string>(OPAL_FIELDS[0]!.id)
  const activeField = OPAL_FIELDS.find((field) => field.id === activeId) ?? OPAL_FIELDS[0]!

  return (
    <section
      aria-labelledby="opal-fields-heading"
      className="mt-sec border-t border-rule-2 pt-10 md:pt-14"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-accent">
            <AustralianOriginIcon className="h-4 w-4" />
            Where our stones come from
          </p>
          <h2
            id="opal-fields-heading"
            className="mt-2 font-serif text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.06] tracking-[-0.02em] text-ink"
          >
            Australian opal fields
          </h2>
        </div>
        <p className="max-w-[44ch] text-sm leading-6 text-ink-2">
          Over 95% of the world&apos;s precious opal formed in Australia&apos;s Great Artesian
          Basin. Select a field to see how its geology shapes the stone.
        </p>
      </div>

      {/* Field selector tabs */}
      <div
        role="tablist"
        aria-label="Australian opal mining fields"
        className="mt-6 flex flex-wrap gap-2"
      >
        {OPAL_FIELDS.map((field) => {
          const active = field.id === activeField.id
          return (
            <button
              key={field.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveId(field.id)}
              className={cn(
                'inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
                active
                  ? 'border-ink bg-ink text-bg'
                  : 'border-rule bg-bg text-ink hover:border-rule-2'
              )}
            >
              {field.name}
            </button>
          )
        })}
      </div>

      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-8">
        {/* Interactive Australian Basin Map */}
        <div className="relative overflow-hidden rounded-sm border border-rule bg-plinth p-4 sm:p-6">
          <svg
            viewBox="0 0 390 300"
            role="img"
            aria-label="Map of Australia highlighting Lightning Ridge, Coober Pedy, Mintabie, and Queensland Boulder opal fields"
            className="h-auto w-full"
          >
            {/* Subtle cartographic grid lines */}
            <g stroke="#d3cabd" strokeWidth="0.6" strokeDasharray="3 4" opacity="0.65">
              <line x1="20" y1="80" x2="370" y2="80" />
              <line x1="20" y1="150" x2="370" y2="150" />
              <line x1="20" y1="220" x2="370" y2="220" />
              <line x1="110" y1="24" x2="110" y2="276" />
              <line x1="200" y1="24" x2="200" y2="276" />
              <line x1="290" y1="24" x2="290" y2="276" />
            </g>

            {/* Australia mainland silhouette */}
            <path
              d="M 118 68 L 146 56 L 174 52 L 194 42 L 210 56 L 236 62 L 254 34 L 266 56 L 284 82 L 306 112 L 319 144 L 312 178 L 296 206 L 274 228 L 248 234 L 228 224 L 210 206 L 188 198 L 160 198 L 128 206 L 96 208 L 76 196 L 68 172 L 58 144 L 64 118 L 84 94 L 102 82 Z"
              fill="#f5f2ec"
              stroke="#b7ab98"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Tasmania */}
            <path
              d="M 244 252 L 264 252 L 260 272 L 248 274 Z"
              fill="#f5f2ec"
              stroke="#b7ab98"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />

            {/* Great Artesian Basin subtle shaded region */}
            <ellipse
              cx="236"
              cy="144"
              rx="62"
              ry="44"
              transform="rotate(-12 236 144)"
              fill="#7a5c24"
              fillOpacity="0.11"
              stroke="#7a5c24"
              strokeOpacity="0.32"
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            <text
              x="220"
              y="95"
              textAnchor="middle"
              className="fill-ink-3 text-[8.5px] uppercase tracking-[0.14em]"
            >
              Great Artesian Basin
            </text>

            {/* Interactive mining field pins */}
            {OPAL_FIELDS.map((field) => {
              const active = field.id === activeField.id
              return (
                <g
                  key={field.id}
                  onClick={() => setActiveId(field.id)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${field.name} opal field`}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setActiveId(field.id)
                    }
                  }}
                >
                  {active && (
                    <circle
                      cx={field.x}
                      cy={field.y}
                      r="11"
                      fill="#7a5c24"
                      fillOpacity="0.18"
                      stroke="#7a5c24"
                      strokeWidth="1.2"
                    />
                  )}
                  <circle
                    cx={field.x}
                    cy={field.y}
                    r={active ? 5.2 : 4}
                    fill={active ? '#1c1813' : '#7a5c24'}
                    stroke="#f5f2ec"
                    strokeWidth="1.6"
                  />
                  <text
                    x={field.labelX}
                    y={field.labelY}
                    textAnchor={field.labelAnchor}
                    className={cn(
                      'select-none text-[10.5px] transition-colors',
                      active ? 'fill-ink font-semibold' : 'fill-ink-2 font-medium'
                    )}
                  >
                    {field.name}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Selected Field Dossier */}
        <div
          role="tabpanel"
          aria-label={activeField.name}
          className="flex flex-col justify-between rounded-sm border border-rule bg-bg p-6 sm:p-7"
        >
          <div>
            <p className="text-xs uppercase tracking-[0.1em] text-accent">{activeField.region}</p>
            <h3 className="mt-1.5 font-serif text-2xl text-ink sm:text-[1.75rem]">
              {activeField.name}
            </h3>
            <p className="mt-1 text-xs font-medium text-ink-3">{activeField.opalType}</p>

            <p className="mt-4 text-sm leading-6 text-ink-2">{activeField.description}</p>

            <dl className="mt-5 space-y-3 border-t border-rule pt-4 text-xs">
              <div>
                <dt className="uppercase tracking-[0.08em] text-ink-3">Typical body tone</dt>
                <dd className="mt-0.5 text-sm text-ink">{activeField.bodyTone}</dd>
              </div>
              <div>
                <dt className="uppercase tracking-[0.08em] text-ink-3">Formation</dt>
                <dd className="mt-0.5 leading-5 text-ink-2">{activeField.geology}</dd>
              </div>
              <div>
                <dt className="uppercase tracking-[0.08em] text-ink-3">Signature palette</dt>
                <dd className="mt-1.5 flex items-center gap-2">
                  {activeField.swatches.map((hex) => (
                    <span
                      key={hex}
                      aria-hidden="true"
                      className="h-5 w-5 rounded-full border border-black/15 shadow-inner"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 border-t border-rule pt-4">
            <Link
              href={activeField.storeHref}
              className="inline-flex items-center gap-2 text-sm font-medium text-ink underline decoration-rule-2 underline-offset-4 transition-colors hover:decoration-ink"
            >
              Browse {activeField.name} pieces
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
