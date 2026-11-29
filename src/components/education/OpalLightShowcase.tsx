'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Flame, Sparkles, Sun } from 'lucide-react'
import { LoupeInspectIcon } from '@/components/icons/OpalIcons'
import { cn } from '@/lib/utils'

interface LightingEnvironment {
  id: 'daylight' | 'gallery' | 'candlelight'
  label: string
  kelvin: string
  note: string
  imageFilter: string
  overlayTint: string
  sheenColor: string
}

const LIGHTING_MODES: readonly LightingEnvironment[] = [
  {
    id: 'daylight',
    label: 'Morning daylight',
    kelvin: '6500K',
    note: 'Crisp blue-white sunlight awakens electric aqua, teal, and violet flashes across dark and crystal opals.',
    imageFilter: 'contrast(1.04) saturate(1.06) brightness(1.03)',
    overlayTint: 'rgba(218, 238, 255, 0.08)',
    sheenColor: 'rgba(225, 248, 255, 0.34)',
  },
  {
    id: 'gallery',
    label: 'Studio white',
    kelvin: '4500K',
    note: 'Balanced gallery light reveals true body tone and natural play-of-colour—the exact light we photograph in.',
    imageFilter: 'contrast(1.01) saturate(1.0) brightness(1.0)',
    overlayTint: 'rgba(255, 250, 242, 0.04)',
    sheenColor: 'rgba(255, 252, 244, 0.28)',
  },
  {
    id: 'candlelight',
    label: 'Evening candlelight',
    kelvin: '2700K',
    note: 'Warm tungsten and dinner-table light brings out glowing ember reds, copper gold, and rich green depth.',
    imageFilter: 'contrast(1.08) saturate(1.12) sepia(0.14) brightness(0.95)',
    overlayTint: 'rgba(186, 114, 42, 0.14)',
    sheenColor: 'rgba(255, 214, 152, 0.34)',
  },
] as const

const SPECIMEN_VIEWS = [
  {
    id: 'loose-stones',
    label: 'Australian loose opals',
    caption: 'Six unretouched Australian opals photographed on natural dark slate',
    image: '/images/customs/custom-3.jpg',
    href: '/store?category=raw-opals',
  },
  {
    id: 'aurora-ring',
    label: 'Aurora granulated ring',
    caption: 'Pear cabochon framed in hand-fused silver granules',
    image: '/images/products/20210819_102625-1.jpg',
    href: '/services/design?y=aurora',
  },
  {
    id: 'gemini-ring',
    label: 'Gemini bezel ring',
    caption: 'Oval cabochon seated low in an oxidized sterling bezel',
    image: '/images/products/20210819_101941.jpg',
    href: '/services/design?y=gemini',
  },
] as const

export function OpalLightShowcase() {
  const [modeId, setModeId] = useState<LightingEnvironment['id']>('gallery')
  const [specimenId, setSpecimenId] = useState<(typeof SPECIMEN_VIEWS)[number]['id']>('loose-stones')
  const [tiltAngle, setTiltAngle] = useState(0)

  const mode = LIGHTING_MODES.find((item) => item.id === modeId) ?? LIGHTING_MODES[1]!
  const specimen = SPECIMEN_VIEWS.find((item) => item.id === specimenId) ?? SPECIMEN_VIEWS[0]!

  const glareX = 50 + tiltAngle * 1.45
  const glareY = 38 - Math.abs(tiltAngle) * 0.35

  return (
    <section
      aria-labelledby="opal-light-heading"
      className="mt-14 border-t border-rule-2 pt-10 md:mt-[clamp(48px,5.5vw,84px)] md:pt-14"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-accent">
            <LoupeInspectIcon className="h-4 w-4" />
            Living Colour Optics
          </p>
          <h2
            id="opal-light-heading"
            className="mt-1.5 font-serif text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.06] tracking-[-0.02em] text-ink"
          >
            See how opal shifts with light
          </h2>
        </div>
        <p className="max-w-[44ch] text-sm leading-6 text-ink-2">
          Microscopic silica spheres inside Australian opal diffract light differently from morning
          sun to evening rooms. Test the light temperature and tilt below.
        </p>
      </div>

      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-8">
        {/* Interactive Lit Plinth */}
        <div className="relative overflow-hidden rounded-sm border border-rule bg-ink">
          <div
            className="relative aspect-[16/10] w-full overflow-hidden transition-transform duration-300 ease-out"
            style={{
              transform: `perspective(1000px) rotateY(${tiltAngle * 0.22}deg) scale(1.02)`,
            }}
          >
            <Image
              src={specimen.image}
              alt={specimen.caption}
              fill
              sizes="(max-width: 1024px) 100vw, 56vw"
              className="object-cover transition-[filter] duration-300"
              style={{ filter: mode.imageFilter }}
            />
            {/* Ambient colour temperature wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-colors duration-300"
              style={{ backgroundColor: mode.overlayTint }}
            />
            {/* Dynamic optical light sweep across stone surface */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-screen transition-[background] duration-150"
              style={{
                background: `radial-gradient(ellipse 46% 36% at ${glareX}% ${glareY}%, ${mode.sheenColor} 0%, transparent 72%)`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bg/15 bg-ink px-4 py-3 text-xs text-bg/85">
            <span>{specimen.caption}</span>
            <span className="rounded-full border border-bg/20 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-plinth">
              {mode.label} · {mode.kelvin}
            </span>
          </div>
        </div>

        {/* Lighting & Tilt Atelier Console */}
        <div className="flex flex-col justify-between gap-5 rounded-sm border border-rule bg-plinth/55 p-6">
          <div className="space-y-5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
                1. Light temperature
              </p>
              <div role="group" aria-label="Lighting environment" className="mt-2.5 grid grid-cols-3 gap-2">
                {LIGHTING_MODES.map((item) => {
                  const active = item.id === mode.id
                  const Icon =
                    item.id === 'daylight'
                      ? Sun
                      : item.id === 'candlelight'
                        ? Flame
                        : Sparkles
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setModeId(item.id)}
                      className={cn(
                        'flex flex-col items-start gap-1 rounded-sm border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        active
                          ? 'border-ink bg-ink text-bg'
                          : 'border-rule bg-bg text-ink hover:border-rule-2'
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className={cn('h-4 w-4', active ? 'text-plinth' : 'text-accent')}
                      />
                      <span className="text-xs font-medium leading-tight">{item.label}</span>
                      <span
                        className={cn(
                          'text-[10px] tabular-nums',
                          active ? 'text-bg/70' : 'text-ink-3'
                        )}
                      >
                        {item.kelvin}
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className="mt-3 text-xs leading-5 text-ink-2">{mode.note}</p>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="opal-tilt-slider"
                  className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3"
                >
                  2. Viewing angle
                </label>
                <span className="tabular-nums font-medium text-ink">
                  {tiltAngle > 0 ? `+${tiltAngle}°` : `${tiltAngle}°`}
                </span>
              </div>
              <input
                id="opal-tilt-slider"
                type="range"
                min={-30}
                max={30}
                step={1}
                value={tiltAngle}
                onChange={(event) => setTiltAngle(Number(event.target.value))}
                className="mt-2 h-2 w-full cursor-pointer accent-ink"
              />
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
                3. Studio specimen
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SPECIMEN_VIEWS.map((item) => {
                  const active = item.id === specimen.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSpecimenId(item.id)}
                      className={cn(
                        'inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-medium transition-colors',
                        active
                          ? 'border-ink bg-ink text-bg'
                          : 'border-rule bg-bg text-ink hover:border-rule-2'
                      )}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-rule pt-4">
            <Link
              href={specimen.href}
              className="inline-flex items-center gap-2 text-sm font-medium text-ink underline decoration-rule-2 underline-offset-4 transition-colors hover:decoration-ink"
            >
              Inspect in the 3D studio
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
