'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Check, Ruler, Sparkles, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BezelRingIcon, OpalCabochonIcon } from '@/components/icons/OpalIcons'
import { metals, opalPlacementFromConfig, ringStyles } from './config'
import type { BuilderOpal, RingConfig } from './config'
import { OpalFaceImage } from './OpalFaceImage'
import {
  bandWidthPresets,
  metalFinishPresets,
  recessFinishPresets,
  type BandWidthId,
  type EngravingFontId,
  type MetalFinishId,
  type RecessFinishId,
} from './procedural-textures'

export interface RingSizeRow {
  us: number
  au: string
  eu: number
  diameterMm: number
  circumferenceMm: number
}

export const RING_SIZE_TABLE: readonly RingSizeRow[] = [
  { us: 4, au: 'H', eu: 46.8, diameterMm: 14.9, circumferenceMm: 46.8 },
  { us: 4.5, au: 'I', eu: 48.0, diameterMm: 15.3, circumferenceMm: 48.0 },
  { us: 5, au: 'J½', eu: 49.3, diameterMm: 15.7, circumferenceMm: 49.3 },
  { us: 5.5, au: 'K½', eu: 50.6, diameterMm: 16.1, circumferenceMm: 50.6 },
  { us: 6, au: 'L½', eu: 51.9, diameterMm: 16.5, circumferenceMm: 51.9 },
  { us: 6.5, au: 'M½', eu: 53.1, diameterMm: 16.9, circumferenceMm: 53.1 },
  { us: 7, au: 'N½', eu: 54.4, diameterMm: 17.3, circumferenceMm: 54.4 },
  { us: 7.5, au: 'O½', eu: 55.7, diameterMm: 17.7, circumferenceMm: 55.7 },
  { us: 8, au: 'P½', eu: 57.0, diameterMm: 18.1, circumferenceMm: 57.0 },
  { us: 8.5, au: 'Q½', eu: 58.3, diameterMm: 18.5, circumferenceMm: 58.3 },
  { us: 9, au: 'R½', eu: 59.5, diameterMm: 18.9, circumferenceMm: 59.5 },
  { us: 9.5, au: 'S½', eu: 60.8, diameterMm: 19.4, circumferenceMm: 60.8 },
  { us: 10, au: 'T½', eu: 62.1, diameterMm: 19.8, circumferenceMm: 62.1 },
  { us: 10.5, au: 'U½', eu: 63.4, diameterMm: 20.2, circumferenceMm: 63.4 },
  { us: 11, au: 'V½', eu: 64.6, diameterMm: 20.6, circumferenceMm: 64.6 },
  { us: 11.5, au: 'W½', eu: 65.9, diameterMm: 21.0, circumferenceMm: 65.9 },
  { us: 12, au: 'X½', eu: 67.2, diameterMm: 21.4, circumferenceMm: 67.2 },
  { us: 12.5, au: 'Y½', eu: 68.5, diameterMm: 21.8, circumferenceMm: 68.5 },
  { us: 13, au: 'Z+1', eu: 69.7, diameterMm: 22.2, circumferenceMm: 69.7 },
] as const

export function getRingSizeInfo(usSize: number): RingSizeRow {
  return (
    RING_SIZE_TABLE.find((row) => row.us === usSize) ?? {
      us: usSize,
      au: 'N½',
      eu: 54.4,
      diameterMm: Number((14.9 + (usSize - 4) * 0.815).toFixed(1)),
      circumferenceMm: Number(((14.9 + (usSize - 4) * 0.815) * Math.PI).toFixed(1)),
    }
  )
}

export interface SavedDesignConcept {
  id: string
  createdAt: number
  config: RingConfig
  bandWidth?: BandWidthId
  metalFinish: MetalFinishId
  recessFinish?: RecessFinishId
  engravingText: string
  engravingFont: EngravingFontId
  description: string
  estimateTotal: string | null
  estimateDetail: string
  opalName?: string
  thumbnailDataUrl?: string
  contactHref: string
}

const SKIN_TONES = [
  {
    id: 'porcelain',
    label: 'Porcelain',
    swatch: '#f3dccb',
    light: '#fae9dc',
    mid: '#ebd0bc',
    shadow: '#cfa990',
    nail: '#f8ede5',
  },
  {
    id: 'warm-sand',
    label: 'Warm sand',
    swatch: '#e1b894',
    light: '#edd0b4',
    mid: '#d9ab83',
    shadow: '#b3805a',
    nail: '#f0d8c4',
  },
  {
    id: 'olive',
    label: 'Olive',
    swatch: '#b98862',
    light: '#caa07d',
    mid: '#af7d57',
    shadow: '#835638',
    nail: '#cfa98c',
  },
  {
    id: 'deep',
    label: 'Deep espresso',
    swatch: '#6b4532',
    light: '#845943',
    mid: '#643f2d',
    shadow: '#3e2418',
    nail: '#966b56',
  },
] as const

const METAL_HAND_COLOURS: Record<
  RingConfig['metal'],
  { light: string; mid: string; dark: string }
> = {
  'sterling-silver': { light: '#f4f6f8', mid: '#c4c9d0', dark: '#6d737c' },
  '9ct-gold': { light: '#f7e6bb', mid: '#cfa963', dark: '#80622b' },
  '14k-gold': { light: '#fae5a6', mid: '#d6ab4d', dark: '#85601a' },
  '18k-gold': { light: '#ffe594', mid: '#daa630', dark: '#885f0e' },
  'white-gold': { light: '#f6f7f5', mid: '#cbceca', dark: '#767975' },
  'rose-gold': { light: '#fadad0', mid: '#d39278', dark: '#854e3a' },
  platinum: { light: '#f1f4f7', mid: '#bcc2ca', dark: '#656c75' },
}

function getStoneMmDimensions(
  config: RingConfig,
  selectedOpal?: BuilderOpal
): { widthMm: number; lengthMm: number; measured: boolean } {
  const dims = selectedOpal?.visual.dimensionsMm
  if (dims && dims.width > 0 && dims.length > 0) {
    return {
      widthMm: Number(dims.width.toFixed(1)),
      lengthMm: Number(dims.length.toFixed(1)),
      measured: true,
    }
  }
  const aspect = selectedOpal?.visual.aspectRatio ?? (config.shape === 'elongated' ? 1.55 : 1.28)
  const baseWidth = config.shape === 'round' ? 8.5 : 8.0
  return {
    widthMm: Number(baseWidth.toFixed(1)),
    lengthMm: Number((baseWidth * aspect).toFixed(1)),
    measured: false,
  }
}

function buildStoneSvgPath(
  shape: RingConfig['shape'],
  cx: number,
  cy: number,
  rx: number,
  ry: number
): string {
  const pts: string[] = []
  const steps = 48
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2
    let x = Math.cos(t) * rx
    let y = Math.sin(t) * ry

    if (shape === 'pear') {
      // Teardrop / pear pointing toward fingertip (top = -y)
      const ny = Math.sin(t)
      const taper = ny < 0 ? 1 - Math.abs(ny) * 0.44 : 1 + ny * 0.08
      x = Math.cos(t) * rx * taper
      y = ny * ry
    } else if (shape === 'cushion') {
      const cos = Math.cos(t)
      const sin = Math.sin(t)
      x = Math.sign(cos) * Math.pow(Math.abs(cos), 0.72) * rx
      y = Math.sign(sin) * Math.pow(Math.abs(sin), 0.72) * ry
    } else if (shape === 'heart') {
      // Classic parametric heart normalized to rx/ry
      const hx = 16 * Math.pow(Math.sin(t), 3)
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
      x = (hx / 16.5) * rx
      y = (hy / 15.5) * ry
    }

    pts.push(`${i === 0 ? 'M' : 'L'} ${(cx + x).toFixed(2)} ${(cy + y).toFixed(2)}`)
  }
  return `${pts.join(' ')} Z`
}

function buildGranulePoints(
  shape: RingConfig['shape'],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count = 18
): Array<{ cx: number; cy: number }> {
  return Array.from({ length: count }, (_, i) => {
    const t = (i / count) * Math.PI * 2
    let x = Math.cos(t) * rx
    let y = Math.sin(t) * ry
    if (shape === 'pear') {
      const ny = Math.sin(t)
      const taper = ny < 0 ? 1 - Math.abs(ny) * 0.44 : 1 + ny * 0.08
      x = Math.cos(t) * rx * taper
      y = ny * ry
    } else if (shape === 'cushion') {
      const cos = Math.cos(t)
      const sin = Math.sin(t)
      x = Math.sign(cos) * Math.pow(Math.abs(cos), 0.72) * rx
      y = Math.sign(sin) * Math.pow(Math.abs(sin), 0.72) * ry
    } else if (shape === 'heart') {
      const hx = 16 * Math.pow(Math.sin(t), 3)
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
      x = (hx / 16.5) * rx
      y = (hy / 15.5) * ry
    }
    return { cx: cx + x, cy: cy + y }
  })
}

export function AtelierHandPreviewModal({
  bandWidth = 'classic',
  config,
  metalFinish,
  onClose,
  onSelectMetal,
  recessFinish = 'patina',
  selectedOpal,
}: {
  bandWidth?: BandWidthId
  config: RingConfig
  metalFinish: MetalFinishId
  onClose: () => void
  onSelectMetal?: (metal: RingConfig['metal']) => void
  recessFinish?: RecessFinishId
  selectedOpal?: BuilderOpal
}) {
  const [skinToneId, setSkinToneId] = useState<(typeof SKIN_TONES)[number]['id']>('warm-sand')
  const skin = SKIN_TONES.find((tone) => tone.id === skinToneId) ?? SKIN_TONES[1]!
  const sizeRow = getRingSizeInfo(config.size)
  const { widthMm, lengthMm, measured } = getStoneMmDimensions(config, selectedOpal)
  const metalPalette = METAL_HAND_COLOURS[config.metal]
  const styleOption = ringStyles.find((item) => item.id === config.style) ?? ringStyles[0]!
  const bandScale = bandWidthPresets[bandWidth].widthScale

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // True proportional pixel scale inside 260×300 hand studio stage (5.2px per mm)
  const pxPerMm = 5.2
  const fingerWidthPx = Math.min(118, Math.max(76, sizeRow.diameterMm * pxPerMm))
  const stoneWidthPx = Math.min(82, Math.max(28, widthMm * pxPerMm))
  const stoneHeightPx = Math.min(102, Math.max(28, lengthMm * pxPerMm))
  const coveragePct = Math.min(98, Math.round((widthMm / sizeRow.diameterMm) * 100))
  const bandHeightPx = Math.round((config.band === 'chunky' ? 15 : 11) * bandScale)
  const isBeaded = styleOption.setting === 'beaded'
  const isClaw = styleOption.setting.startsWith('claw')
  const stoneRx = stoneWidthPx / 2
  const stoneRy = stoneHeightPx / 2

  const shadowPath = buildStoneSvgPath(
    config.shape,
    133,
    196,
    stoneRx + (isBeaded ? 9 : 6),
    stoneRy + (isBeaded ? 9 : 6)
  )
  const haloBackingPath = buildStoneSvgPath(config.shape, 130, 192, stoneRx + 8, stoneRy + 8)
  const bezelPath = buildStoneSvgPath(
    config.shape,
    130,
    192,
    stoneRx + (isClaw ? 1.5 : 4),
    stoneRy + (isClaw ? 1.5 : 4)
  )
  const stonePath = buildStoneSvgPath(config.shape, 130, 192, stoneRx, stoneRy)
  const granuleDots = isBeaded
    ? buildGranulePoints(config.shape, 130, 192, stoneRx + 5.5, stoneRy + 5.5, 18)
    : []

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="On-finger proportion and skin-tone studio"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-sm border border-rule bg-bg text-ink shadow-2xl">
        <div className="flex items-center justify-between border-b border-rule px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              Atelier scale &amp; skin-tone preview
            </p>
            <h2 className="mt-0.5 font-serif text-xl text-ink sm:text-2xl">
              How it wears on the hand
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close on-finger studio"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rule text-ink-2 transition-colors hover:border-ink hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* Proportional Hand & Real Stone Composite */}
          <div className="relative flex items-center justify-center bg-plinth/75 p-5 sm:border-r sm:border-rule">
            <div className="relative h-[300px] w-[260px]">
              <svg
                viewBox="0 0 260 300"
                className="h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="skin-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={skin.shadow} />
                    <stop offset="28%" stopColor={skin.light} />
                    <stop offset="68%" stopColor={skin.mid} />
                    <stop offset="100%" stopColor={skin.shadow} />
                  </linearGradient>
                  <linearGradient id="side-finger-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={skin.shadow} stopOpacity="0.88" />
                    <stop offset="50%" stopColor={skin.mid} stopOpacity="0.9" />
                    <stop offset="100%" stopColor={skin.shadow} stopOpacity="0.88" />
                  </linearGradient>
                  <linearGradient id="metal-band-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={metalPalette.dark} />
                    <stop offset="24%" stopColor={metalPalette.light} />
                    <stop offset="55%" stopColor={metalPalette.mid} />
                    <stop offset="82%" stopColor={metalPalette.light} />
                    <stop offset="100%" stopColor={metalPalette.dark} />
                  </linearGradient>
                </defs>

                {/* Adjacent subtle middle & pinky finger silhouettes for natural proportion */}
                <path
                  d={`M ${130 - fingerWidthPx * 1.42} 300 L ${130 - fingerWidthPx * 1.32} 54 Q ${130 - fingerWidthPx * 0.96} 18 ${130 - fingerWidthPx * 0.6} 54 L ${130 - fingerWidthPx * 0.52} 300 Z`}
                  fill="url(#side-finger-grad)"
                  opacity="0.52"
                />
                <path
                  d={`M ${130 + fingerWidthPx * 0.52} 300 L ${130 + fingerWidthPx * 0.58} 102 Q ${130 + fingerWidthPx * 0.92} 72 ${130 + fingerWidthPx * 1.24} 102 L ${130 + fingerWidthPx * 1.34} 300 Z`}
                  fill="url(#side-finger-grad)"
                  opacity="0.48"
                />

                {/* Primary ring finger scaled to exact inner ring diameter */}
                <path
                  d={`M ${130 - fingerWidthPx / 2 - 4} 300 L ${130 - fingerWidthPx / 2 + 2} 66 Q ${130 - fingerWidthPx / 2 + 4} 28 130 28 Q ${130 + fingerWidthPx / 2 - 4} 28 ${130 + fingerWidthPx / 2 - 2} 66 L ${130 + fingerWidthPx / 2 + 4} 300 Z`}
                  fill="url(#skin-grad)"
                  stroke={skin.shadow}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                {/* Fingernail */}
                <rect
                  x={130 - fingerWidthPx * 0.27}
                  y="34"
                  width={fingerWidthPx * 0.54}
                  height="32"
                  rx="14"
                  fill={skin.nail}
                  stroke={skin.shadow}
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
                {/* Subtle knuckle crease lines */}
                <path
                  d={`M ${130 - fingerWidthPx * 0.28} 118 Q 130 114 ${130 + fingerWidthPx * 0.28} 118`}
                  fill="none"
                  stroke={skin.shadow}
                  strokeOpacity="0.32"
                  strokeWidth="1.2"
                />
                <path
                  d={`M ${130 - fingerWidthPx * 0.34} 198 Q 130 194 ${130 + fingerWidthPx * 0.34} 198`}
                  fill="none"
                  stroke={skin.shadow}
                  strokeOpacity="0.22"
                  strokeWidth="1.2"
                />

                {/* Soft ring shadow on skin matching actual stone silhouette */}
                <path d={shadowPath} fill="#1c1813" fillOpacity="0.2" />

                {/* Ring band wrapping finger */}
                <rect
                  x={130 - fingerWidthPx / 2 - 4}
                  y={192 - bandHeightPx / 2}
                  width={fingerWidthPx + 8}
                  height={bandHeightPx}
                  rx="4"
                  fill="url(#metal-band-grad)"
                  stroke={metalPalette.dark}
                  strokeWidth="0.9"
                />

                {/* Oxidized or bright halo backing for granulated styles */}
                {isBeaded && (
                  <path
                    d={haloBackingPath}
                    fill={recessFinish === 'bright' ? metalPalette.mid : '#1d1b18'}
                  />
                )}

                {/* Bezel or claw metallic cup matching actual silhouette */}
                <path
                  d={bezelPath}
                  fill="url(#metal-band-grad)"
                  stroke={metalPalette.dark}
                  strokeWidth="1"
                />

                {/* Molten granules around beaded styles */}
                {granuleDots.map((dot, idx) => (
                  <circle
                    key={idx}
                    cx={dot.cx}
                    cy={dot.cy}
                    r="2.9"
                    fill={metalPalette.light}
                    stroke={metalPalette.dark}
                    strokeWidth="0.65"
                  />
                ))}

                {/* Fallback procedural opal silhouette if no store photo selected */}
                {!selectedOpal && (
                  <>
                    <path d={stonePath} fill="#1c5064" />
                    <ellipse
                      cx={130 - stoneRx * 0.22}
                      cy={192 - stoneRy * 0.25}
                      rx={stoneRx * 0.34}
                      ry={stoneRy * 0.22}
                      fill="#7ef2dc"
                      fillOpacity="0.34"
                    />
                  </>
                )}

                {/* Claw prongs overlay */}
                {isClaw &&
                  [45, 135, 225, 315].map((deg) => {
                    const rad = (deg * Math.PI) / 180
                    return (
                      <circle
                        key={deg}
                        cx={130 + Math.cos(rad) * (stoneWidthPx / 2 + 0.5)}
                        cy={192 + Math.sin(rad) * (stoneHeightPx / 2 + 0.5)}
                        r="2.8"
                        fill={metalPalette.light}
                        stroke={metalPalette.dark}
                        strokeWidth="0.8"
                      />
                    )
                  })}
              </svg>

              {/* Real chosen opal photo overlaid precisely into the bezel seat */}
              {selectedOpal && (
                <div
                  className="pointer-events-none absolute left-1/2 top-[192px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full shadow-[inset_0_-3px_6px_rgb(0_0_0/0.35),inset_0_2px_4px_rgb(255_255_255/0.35)]"
                  style={{ width: `${stoneWidthPx}px`, height: `${stoneHeightPx}px` }}
                >
                  <OpalFaceImage
                    opal={selectedOpal}
                    placement={opalPlacementFromConfig(config)}
                    alt=""
                    clipToStone={selectedOpal.selectionKind === 'individual'}
                    sizes="96px"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Controls & Scale Readout */}
          <div className="flex flex-col justify-between gap-5 p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
                  Skin tone
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SKIN_TONES.map((tone) => {
                    const active = tone.id === skinToneId
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSkinToneId(tone.id)}
                        className={cn(
                          'inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors',
                          active
                            ? 'border-ink bg-ink text-bg'
                            : 'border-rule bg-bg text-ink hover:border-rule-2'
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: tone.swatch }}
                        />
                        {tone.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {onSelectMetal && (
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
                    Compare metal on skin
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {metals.map((metal) => {
                      const active = metal.id === config.metal
                      return (
                        <button
                          key={metal.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onSelectMetal(metal.id)}
                          className={cn(
                            'inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors',
                            active
                              ? 'border-ink bg-ink text-bg'
                              : 'border-rule bg-bg text-ink hover:border-rule-2'
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 rounded-full border border-black/20"
                            style={{ backgroundColor: metal.colour }}
                          />
                          {metal.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <dl className="grid grid-cols-2 gap-3 border-t border-rule pt-4 text-xs">
                <div>
                  <dt className="uppercase tracking-[0.08em] text-ink-3">Ring size</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">
                    US {sizeRow.us} · AU {sizeRow.au}
                  </dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.08em] text-ink-3">Inside band</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">{sizeRow.diameterMm} mm</dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.08em] text-ink-3">Opal face</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">
                    {widthMm} × {lengthMm} mm
                  </dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.08em] text-ink-3">Finger coverage</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">{coveragePct}% of width</dd>
                </div>
              </dl>
            </div>

            <p className="text-xs leading-5 text-ink-2">
              Showing {styleOption.label} ({bandWidthPresets[bandWidth].label.toLowerCase()}{' '}
              {bandWidthPresets[bandWidth].mmLabel} band,{' '}
              {metalFinishPresets[metalFinish].label.toLowerCase()},{' '}
              {recessFinishPresets[recessFinish].label.toLowerCase()} ·{' '}
              {measured ? 'measured stone proportions' : 'estimated guide proportions'}).
            </p>
          </div>
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal
}

export function RingSizeGuideModal({
  currentSize,
  onApply,
  onClose,
}: {
  currentSize: number
  onApply: (size: number) => void
  onClose: () => void
}) {
  const initialIndex = Math.max(
    0,
    RING_SIZE_TABLE.findIndex((row) => row.us === currentSize)
  )
  const [index, setIndex] = useState(initialIndex)
  const active = RING_SIZE_TABLE[index] ?? RING_SIZE_TABLE[6]!

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // Visual gauge diameter in px scaled proportionally from 14.9mm..22.2mm
  const circlePx = Math.round(active.diameterMm * 4.4)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Australian and US ring size guide"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-sm border border-rule bg-bg text-ink shadow-2xl">
        <div className="flex items-center justify-between border-b border-rule px-5 py-4 sm:px-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              <Ruler aria-hidden="true" className="h-3.5 w-3.5" />
              International Ring Sizer
            </p>
            <h2 className="mt-0.5 font-serif text-xl text-ink sm:text-2xl">
              Find your exact size
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ring size guide"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rule text-ink-2 transition-colors hover:border-ink hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {/* Interactive ring circle gauge + readout */}
          <div className="grid items-center gap-5 rounded-sm border border-rule bg-plinth/60 p-4 sm:grid-cols-[132px_minmax(0,1fr)]">
            <div className="flex h-[116px] w-[116px] items-center justify-center justify-self-center">
              <div
                className="relative flex items-center justify-center rounded-full border-[5px] border-ink bg-bg shadow-inner transition-all duration-150"
                style={{ width: `${circlePx}px`, height: `${circlePx}px` }}
              >
                <span className="h-px w-full bg-accent/60" aria-hidden="true" />
                <span className="absolute rounded-full bg-bg px-1.5 text-[10px] font-semibold tabular-nums text-ink">
                  {active.diameterMm} mm
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-sm border border-rule bg-bg px-2 py-2">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-ink-3">AU / UK</p>
                  <p className="mt-0.5 font-serif text-xl text-ink">{active.au}</p>
                </div>
                <div className="rounded-sm border border-rule bg-bg px-2 py-2">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-ink-3">US</p>
                  <p className="mt-0.5 font-serif text-xl text-ink">{active.us}</p>
                </div>
                <div className="rounded-sm border border-rule bg-bg px-2 py-2">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-ink-3">EU</p>
                  <p className="mt-0.5 font-serif text-xl text-ink">{active.eu}</p>
                </div>
              </div>
              <p className="text-xs text-ink-2">
                Inside diameter <strong className="text-ink">{active.diameterMm} mm</strong> ·
                Inside circumference{' '}
                <strong className="text-ink">{active.circumferenceMm} mm</strong>
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="ring-size-slider" className="flex justify-between text-xs font-medium text-ink">
              <span>Slide to match your measurement</span>
              <span className="text-ink-2">US {active.us} / AU {active.au}</span>
            </label>
            <input
              id="ring-size-slider"
              type="range"
              min={0}
              max={RING_SIZE_TABLE.length - 1}
              step={1}
              value={index}
              onChange={(event) => setIndex(Number(event.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-ink"
            />
          </div>

          <ol className="grid gap-2 border-t border-rule pt-4 text-xs leading-5 text-ink-2 sm:grid-cols-3 sm:gap-4">
            <li>
              <strong className="block font-medium text-ink">1. Measure an existing ring</strong>
              Lay a ring that fits that finger flat on a ruler and measure the inside edge-to-edge
              diameter in mm.
            </li>
            <li>
              <strong className="block font-medium text-ink">2. Or wrap a paper strip</strong>
              Wrap snug around the base of the finger, mark the overlap, and match the length to
              circumference (mm).
            </li>
            <li>
              <strong className="block font-medium text-ink">3. Chunky bands fit snugger</strong>
              If choosing a wide band or between half sizes, step up half a size for warm Australian
              days.
            </li>
          </ol>

          <div className="flex items-center justify-end gap-3 border-t border-rule pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-10 items-center rounded-full border border-rule px-4 text-xs font-medium text-ink hover:border-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(active.us)
                onClose()
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-5 text-xs font-medium text-bg transition-colors hover:bg-ink/90"
            >
              <Check aria-hidden="true" className="h-3.5 w-3.5" />
              Use US {active.us} (AU {active.au})
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function DesignCompareModal({
  items,
  onClose,
  onLoad,
  onRemove,
}: {
  items: readonly SavedDesignConcept[]
  onClose: () => void
  onLoad: (item: SavedDesignConcept) => void
  onRemove: (id: string) => void
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compare saved ring concepts"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="max-h-[90svh] w-full max-w-4xl overflow-y-auto rounded-sm border border-rule bg-bg text-ink shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-rule bg-bg px-5 py-4 sm:px-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              Studio Shortlist
            </p>
            <h2 className="mt-0.5 font-serif text-xl text-ink sm:text-2xl">
              Compare saved ring concepts ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close design comparison"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rule text-ink-2 transition-colors hover:border-ink hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-2">
              Save two or more concepts in the 3D studio to compare metals, opals, and pricing side
              by side.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const sizeRow = getRingSizeInfo(item.config.size)
                const metalLabel =
                  metals.find((m) => m.id === item.config.metal)?.label ?? item.config.metal
                const styleLabel =
                  ringStyles.find((s) => s.id === item.config.style)?.label ?? item.config.style
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between overflow-hidden rounded-sm border border-rule bg-bg"
                  >
                    <div>
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-plinth">
                        {item.thumbnailDataUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- Live WebGL data URL capture
                          <img
                            src={item.thumbnailDataUrl}
                            alt={item.description}
                            className="h-full w-full bg-plinth object-contain"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-ink-3">
                            <BezelRingIcon className="h-10 w-10" />
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemove(item.id)}
                          aria-label={`Remove ${styleLabel} concept`}
                          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-bg/90 text-ink-2 shadow-sm hover:text-ink"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="p-4">
                        <p className="font-serif text-lg leading-snug text-ink">{styleLabel}</p>
                        <p className="mt-1 text-base font-medium text-ink">
                          {item.estimateTotal ? `${item.estimateTotal} AUD` : item.estimateDetail}
                        </p>
                        <dl className="mt-3 space-y-1.5 border-t border-rule pt-3 text-xs text-ink-2">
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-3">Metal</dt>
                            <dd className="text-right font-medium text-ink">{metalLabel}</dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-3">Finish</dt>
                            <dd className="text-right text-ink">
                              {metalFinishPresets[item.metalFinish].label}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-3">Size</dt>
                            <dd className="text-right text-ink">
                              US {sizeRow.us} · AU {sizeRow.au}
                            </dd>
                          </div>
                          {item.opalName && (
                            <div className="flex justify-between gap-2">
                              <dt className="text-ink-3">Opal</dt>
                              <dd className="truncate text-right text-ink">{item.opalName}</dd>
                            </div>
                          )}
                          {item.engravingText && (
                            <div className="flex justify-between gap-2">
                              <dt className="text-ink-3">Engraving</dt>
                              <dd className="truncate text-right italic text-ink">
                                &ldquo;{item.engravingText}&rdquo;
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 border-t border-rule p-4">
                      <button
                        type="button"
                        onClick={() => {
                          onLoad(item)
                          onClose()
                        }}
                        className="inline-flex min-h-9 w-full items-center justify-center rounded-full border border-rule px-3 text-xs font-medium text-ink transition-colors hover:border-ink"
                      >
                        Load into 3D studio
                      </button>
                      <Link
                        href={item.contactHref}
                        className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-ink px-3 text-xs font-medium text-bg transition-colors hover:bg-ink/90"
                      >
                        Request quote <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function exportAtelierSpecCardPng({
  bandWidth = 'classic',
  canvas,
  config,
  description,
  engravingText,
  estimateLabel,
  metalFinish,
  recessFinish = 'patina',
  selectedOpal,
}: {
  bandWidth?: BandWidthId
  canvas: HTMLCanvasElement
  config: RingConfig
  description: string
  engravingText?: string
  estimateLabel?: string
  metalFinish: MetalFinishId
  recessFinish?: RecessFinishId
  selectedOpal?: BuilderOpal
}): boolean {
  const out = document.createElement('canvas')
  out.width = 1200
  out.height = 1500
  const ctx = out.getContext('2d')
  if (!ctx) return false

  // Warm Gallery linen ground
  ctx.fillStyle = '#f5f2ec'
  ctx.fillRect(0, 0, out.width, out.height)

  // Outer brass hairline border
  ctx.strokeStyle = '#d3c8b6'
  ctx.lineWidth = 2
  ctx.strokeRect(42, 42, out.width - 84, out.height - 84)

  // Editorial atelier masthead
  ctx.fillStyle = '#7a5c24'
  ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('THE GOOD OPAL CO  ·  BESPOKE 3D STUDIO CONCEPT', out.width / 2, 102)

  // Framed 3D ring render (center-cropped square-ish 1040×820)
  const frameX = 80
  const frameY = 136
  const frameW = 1040
  const frameH = 820
  ctx.fillStyle = '#ebe6dd'
  ctx.fillRect(frameX, frameY, frameW, frameH)

  const srcAspect = canvas.width / Math.max(1, canvas.height)
  const dstAspect = frameW / frameH
  let sx = 0
  let sy = 0
  let sw = canvas.width
  let sh = canvas.height
  if (srcAspect > dstAspect) {
    sw = canvas.height * dstAspect
    sx = (canvas.width - sw) / 2
  } else {
    sh = canvas.width / dstAspect
    sy = (canvas.height - sh) / 2
  }
  ctx.drawImage(canvas, sx, sy, sw, sh, frameX, frameY, frameW, frameH)
  ctx.strokeStyle = '#d3c8b6'
  ctx.lineWidth = 1.5
  ctx.strokeRect(frameX, frameY, frameW, frameH)

  // Title & concept summary
  const styleLabel =
    ringStyles.find((s) => s.id === config.style)?.label ?? config.style
  const metalLabel =
    metals.find((m) => m.id === config.metal)?.label ?? config.metal
  const sizeRow = getRingSizeInfo(config.size)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#1c1813'
  ctx.font = '500 44px Georgia, "Times New Roman", serif'
  ctx.fillText(`${styleLabel} Opal Ring`, 84, 1028)

  ctx.fillStyle = '#544c42'
  ctx.font = '400 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(description.slice(0, 82), 84, 1068)

  // Hairline rule
  ctx.strokeStyle = '#d3c8b6'
  ctx.beginPath()
  ctx.moveTo(84, 1098)
  ctx.lineTo(1116, 1098)
  ctx.stroke()

  // Specification grid (2 columns)
  const specRows: Array<[string, string]> = [
    [
      'METAL & CRAFT',
      `${metalLabel} · ${metalFinishPresets[metalFinish].label} · ${bandWidthPresets[bandWidth].label} (${bandWidthPresets[bandWidth].mmLabel})`,
    ],
    [
      'RING SIZE & RECESS',
      `US ${sizeRow.us} · AU ${sizeRow.au} (${sizeRow.diameterMm} mm) · ${recessFinishPresets[recessFinish].label}`,
    ],
    [
      'OPAL STONE',
      selectedOpal
        ? `${selectedOpal.name}${selectedOpal.originLabel ? ` (${selectedOpal.originLabel})` : ''}`
        : 'Collection reference stone',
    ],
    [
      'ENGRAVING',
      engravingText?.trim() ? `"${engravingText.trim()}"` : 'Hallmarked inside band (optional)',
    ],
  ]

  specRows.forEach(([label, value], idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const x = col === 0 ? 84 : 620
    const y = 1144 + row * 94

    ctx.fillStyle = '#7a5c24'
    ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillText(label, x, y)

    ctx.fillStyle = '#1c1813'
    ctx.font = '400 22px Georgia, "Times New Roman", serif'
    const clipped = value.length > 38 ? `${value.slice(0, 36)}…` : value
    ctx.fillText(clipped, x, y + 32)
  })

  // Footer estimate & site URL
  ctx.strokeStyle = '#d3c8b6'
  ctx.beginPath()
  ctx.moveTo(84, 1344)
  ctx.lineTo(1116, 1344)
  ctx.stroke()

  ctx.fillStyle = '#1c1813'
  ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(
    estimateLabel ? `Studio Estimate: ${estimateLabel}` : 'Handcrafted to order in Australia',
    84,
    1398
  )

  ctx.textAlign = 'right'
  ctx.fillStyle = '#6f665b'
  ctx.font = '400 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText('thegoodopalco.com', 1116, 1398)

  const anchor = document.createElement('a')
  anchor.href = out.toDataURL('image/png')
  anchor.download = `good-opal-${config.style}-${config.metal}-spec-card.png`
  anchor.click()
  return true
}

export function ShortlistBadgeIcon({ className }: { className?: string }) {
  return <OpalCabochonIcon className={className} />
}
