'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Check, Ruler, Sparkles, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BezelRingIcon, OpalCabochonIcon } from '@/components/icons/OpalIcons'
import type { BuilderStoneContourV1 } from '@/lib/custom-builder/stone-contour'
import {
  getRingStyleReferenceOpal,
  metals,
  opalPlacementFromConfig,
  ringStyles,
} from './config'
import type { BuilderOpal, RingConfig } from './config'
import { cssSilhouetteClipPath, outlinePoint, soldStyleOutlinePoint } from './geometry'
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
    photo: '/images/studio/hand-porcelain.jpg',
    shadowTint: '#3a2216',
    shadowOpacity: 0.34,
  },
  {
    id: 'warm-sand',
    label: 'Warm sand',
    swatch: '#e1b894',
    photo: '/images/studio/hand-warm-sand.jpg',
    shadowTint: '#2f1a0f',
    shadowOpacity: 0.38,
  },
  {
    id: 'olive',
    label: 'Olive',
    swatch: '#b98862',
    photo: '/images/studio/hand-olive.jpg',
    shadowTint: '#26140b',
    shadowOpacity: 0.42,
  },
  {
    id: 'deep',
    label: 'Deep espresso',
    swatch: '#6b4532',
    photo: '/images/studio/hand-deep.jpg',
    shadowTint: '#120804',
    shadowOpacity: 0.54,
  },
] as const

type SkinToneId = (typeof SKIN_TONES)[number]['id']
type HandFingerId = 'ring' | 'middle' | 'index'

interface HandFingerAnchor {
  id: HandFingerId
  label: string
  cx: number
  cy: number
  widthPx: number
}

const HAND_FINGER_LABELS: readonly { id: HandFingerId; label: string }[] = [
  { id: 'ring', label: 'Ring finger' },
  { id: 'middle', label: 'Middle finger' },
  { id: 'index', label: 'Index finger' },
]

// Individually measured finger coordinates inside each 360x450 (4:5) studio hand plate
// so every ring band hugs the exact left and right skin edges of all 4 plates.
const HAND_FINGERS_BY_TONE: Record<SkinToneId, Record<HandFingerId, HandFingerAnchor>> = {
  porcelain: {
    ring: { id: 'ring', label: 'Ring finger', cx: 137.0, cy: 276, widthPx: 58 },
    middle: { id: 'middle', label: 'Middle finger', cx: 202.0, cy: 264, widthPx: 64 },
    index: { id: 'index', label: 'Index finger', cx: 272.0, cy: 272, widthPx: 68 },
  },
  'warm-sand': {
    ring: { id: 'ring', label: 'Ring finger', cx: 136.0, cy: 276, widthPx: 60 },
    middle: { id: 'middle', label: 'Middle finger', cx: 203.0, cy: 264, widthPx: 66 },
    index: { id: 'index', label: 'Index finger', cx: 273.0, cy: 272, widthPx: 70 },
  },
  olive: {
    ring: { id: 'ring', label: 'Ring finger', cx: 138.5, cy: 276, widthPx: 59 },
    middle: { id: 'middle', label: 'Middle finger', cx: 208.0, cy: 264, widthPx: 66 },
    index: { id: 'index', label: 'Index finger', cx: 288.0, cy: 272, widthPx: 68 },
  },
  deep: {
    ring: { id: 'ring', label: 'Ring finger', cx: 138.0, cy: 276, widthPx: 58 },
    middle: { id: 'middle', label: 'Middle finger', cx: 204.0, cy: 264, widthPx: 64 },
    index: { id: 'index', label: 'Index finger', cx: 280.5, cy: 272, widthPx: 63 },
  },
}

const METAL_HAND_COLOURS: Record<
  RingConfig['metal'],
  { highlight: string; light: string; mid: string; dark: string; edge: string }
> = {
  'sterling-silver': {
    highlight: '#ffffff',
    light: '#eef0f3',
    mid: '#cfd3da',
    dark: '#7e848e',
    edge: '#42464e',
  },
  '9ct-gold': {
    highlight: '#faf6eb',
    light: '#e6dec6',
    mid: '#d1c5a4',
    dark: '#8d8161',
    edge: '#554d37',
  },
  '14k-gold': {
    highlight: '#faf4e2',
    light: '#e8d9b2',
    mid: '#d4be88',
    dark: '#8f7948',
    edge: '#564726',
  },
  '18k-gold': {
    highlight: '#faf1d8',
    light: '#ebd49b',
    mid: '#d8b970',
    dark: '#917435',
    edge: '#564319',
  },
  'white-gold': {
    highlight: '#ffffff',
    light: '#eeece6',
    mid: '#d3cfc6',
    dark: '#86827a',
    edge: '#494641',
  },
  'rose-gold': {
    highlight: '#faf2ee',
    light: '#e6ccc2',
    mid: '#cfa89a',
    dark: '#8b6558',
    edge: '#52382f',
  },
  platinum: {
    highlight: '#fafcff',
    light: '#e3e6ec',
    mid: '#c1c6cf',
    dark: '#737984',
    edge: '#3d4149',
  },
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
  ry: number,
  options?: {
    contour?: BuilderStoneContourV1
    offsetPx?: number
    style?: RingConfig['style']
  }
): string {
  const contour = options?.contour
  const offsetPx = options?.offsetPx ?? 0
  const style = options?.style
  const steps = contour?.radii.length ?? 64
  const pts: string[] = []
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2
    const [x, y] =
      style && offsetPx > 0
        ? soldStyleOutlinePoint(style, shape, angle, rx, ry, offsetPx, contour)
        : outlinePoint(shape, angle, rx, ry, offsetPx, contour)
    pts.push(`${i === 0 ? 'M' : 'L'} ${(cx + x).toFixed(2)} ${(cy - y).toFixed(2)}`)
  }
  return `${pts.join(' ')} Z`
}

function buildGranulePoints(
  shape: RingConfig['shape'],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  offsetPx: number,
  count = 18,
  contour?: BuilderStoneContourV1,
  style?: RingConfig['style']
): Array<{ cx: number; cy: number }> {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2
    const [x, y] = style
      ? soldStyleOutlinePoint(style, shape, angle, rx, ry, offsetPx, contour)
      : outlinePoint(shape, angle, rx, ry, offsetPx, contour)
    return { cx: cx + x, cy: cy - y }
  })
}

function buildNormalizedStoneClipPath(
  shape: RingConfig['shape'],
  rx: number,
  ry: number,
  contour?: BuilderStoneContourV1
): string {
  const steps = contour?.radii.length ?? 64
  const pts: string[] = []
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2
    const [x, y] = outlinePoint(shape, angle, rx, ry, 0, contour)
    const nx = Math.max(0, Math.min(1, 0.5 + x / (rx * 2)))
    const ny = Math.max(0, Math.min(1, 0.5 - y / (ry * 2)))
    pts.push(`${i === 0 ? 'M' : 'L'} ${nx.toFixed(4)} ${ny.toFixed(4)}`)
  }
  return `${pts.join(' ')} Z`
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
  const [skinToneId, setSkinToneId] = useState<SkinToneId>('warm-sand')
  const [fingerId, setFingerId] = useState<HandFingerId>('ring')
  const skin = SKIN_TONES.find((tone) => tone.id === skinToneId) ?? SKIN_TONES[1]!
  const finger = HAND_FINGERS_BY_TONE[skin.id][fingerId]
  const sizeRow = getRingSizeInfo(config.size)
  const displayOpal = selectedOpal ?? getRingStyleReferenceOpal(config.style)
  const { widthMm, lengthMm, measured } = getStoneMmDimensions(config, displayOpal)
  const metalPalette = METAL_HAND_COLOURS[config.metal]
  const styleOption = ringStyles.find((item) => item.id === config.style) ?? ringStyles[0]!
  const bandMm = bandWidth === 'slim' ? 2.0 : bandWidth === 'bold' ? 4.0 : 2.8

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // True millimetre-to-pixel scale derived directly from the photographed finger width,
  // preserving the stone's exact width-to-length ratio across every ring size (US 4 to US 13).
  const stageW = 360
  const stageH = 450
  const fingerWidthPx = finger.widthPx
  const pxPerMm = fingerWidthPx / sizeRow.diameterMm
  const rawStoneWidthPx = Math.max(1, widthMm * pxPerMm)
  const rawStoneHeightPx = Math.max(1, lengthMm * pxPerMm)
  const minAxisPx = 14
  const floorScale = Math.max(1, minAxisPx / Math.min(rawStoneWidthPx, rawStoneHeightPx))
  const ceilScale = Math.min(
    1,
    (fingerWidthPx * 1.12) / (rawStoneWidthPx * floorScale),
    112 / (rawStoneHeightPx * floorScale)
  )
  const uniformScale = floorScale * ceilScale
  const stoneWidthPx = rawStoneWidthPx * uniformScale
  const stoneHeightPx = rawStoneHeightPx * uniformScale
  const stoneContour = displayOpal.visual.contour
  const coveragePct = Math.min(98, Math.round((widthMm / sizeRow.diameterMm) * 100))
  const bandHeightPx = Math.max(
    6.5,
    Math.min(18.5, bandMm * pxPerMm * (config.band === 'chunky' ? 1.24 : 1))
  )

  const isBeaded = styleOption.setting === 'beaded'
  const isClaw = styleOption.setting.startsWith('claw')
  const clawCount =
    styleOption.setting === 'claw-8' ? 8 : styleOption.setting === 'claw-6' ? 6 : 4
  const stoneRx = stoneWidthPx / 2
  const stoneRy = stoneHeightPx / 2
  const cx = finger.cx
  const cy = finger.cy
  const scaleUnit = Math.max(0.68, Math.min(1.22, pxPerMm / 3.6))

  // Gently arched band path hugging flush around the exact photographed finger edges
  const bandLeft = cx - fingerWidthPx / 2 - 1.1
  const bandRight = cx + fingerWidthPx / 2 + 1.1
  const bandTop = cy - bandHeightPx / 2
  const bandBottom = cy + bandHeightPx / 2
  const archLift = 1.4
  const bandWrapPath = `
    M ${bandLeft.toFixed(1)} ${(bandTop + 1.1).toFixed(1)}
    Q ${cx.toFixed(1)} ${(bandTop - archLift).toFixed(1)} ${bandRight.toFixed(1)} ${(bandTop + 1.1).toFixed(1)}
    Q ${(bandRight + 0.8).toFixed(1)} ${cy.toFixed(1)} ${bandRight.toFixed(1)} ${(bandBottom - 0.3).toFixed(1)}
    Q ${cx.toFixed(1)} ${(bandBottom + archLift * 0.65).toFixed(1)} ${bandLeft.toFixed(1)} ${(bandBottom - 0.3).toFixed(1)}
    Q ${(bandLeft - 0.8).toFixed(1)} ${cy.toFixed(1)} ${bandLeft.toFixed(1)} ${(bandTop + 1.1).toFixed(1)}
    Z
  `
  const bandHighlightLine = `M ${(bandLeft + 4).toFixed(1)} ${(bandTop + 2.0).toFixed(1)} Q ${cx.toFixed(1)} ${(bandTop - archLift + 1.6).toFixed(1)} ${(bandRight - 4).toFixed(1)} ${(bandTop + 2.0).toFixed(1)}`
  const hammeredOffsets = [-0.36, -0.22, -0.07, 0.07, 0.22, 0.36].map(
    (factor) => factor * Math.max(24, fingerWidthPx - 8)
  )

  const bezelOffset = (isClaw ? 1.2 : 3.0) * scaleUnit
  const haloBackingOffset = 6.0 * scaleUnit
  const granuleOffset = 4.15 * scaleUnit
  const granuleRadius = Math.max(1.65, Math.min(2.55, 2.25 * scaleUnit))
  const stonePerimeterApprox =
    Math.PI *
    (3 * (stoneRx + stoneRy) - Math.sqrt((3 * stoneRx + stoneRy) * (stoneRx + 3 * stoneRy)))
  const granuleCount = Math.max(14, Math.min(26, Math.round(stonePerimeterApprox / (granuleRadius * 2.55))))
  const clawRx = Math.max(1.75, Math.min(2.75, 2.35 * scaleUnit))
  const clawRy = Math.max(1.25, Math.min(1.95, 1.7 * scaleUnit))

  const headShadowPath = buildStoneSvgPath(config.shape, cx + 3.0, cy + 4.6, stoneRx, stoneRy, {
    contour: stoneContour,
    offsetPx: isBeaded ? haloBackingOffset + 1.2 : bezelOffset + 1.0,
    style: config.style,
  })
  const haloBackingPath = buildStoneSvgPath(config.shape, cx, cy, stoneRx, stoneRy, {
    contour: stoneContour,
    offsetPx: haloBackingOffset,
    style: config.style,
  })
  const bezelOuterPath = buildStoneSvgPath(config.shape, cx, cy, stoneRx, stoneRy, {
    contour: stoneContour,
    offsetPx: bezelOffset,
    style: config.style,
  })
  const bezelInnerSeatPath = buildStoneSvgPath(config.shape, cx, cy, stoneRx, stoneRy, {
    contour: stoneContour,
    offsetPx: 0.7 * scaleUnit,
  })
  const stoneOverlayPath = buildStoneSvgPath(config.shape, cx, cy, stoneRx, stoneRy, {
    contour: stoneContour,
  })
  const normalizedClipPath = buildNormalizedStoneClipPath(
    config.shape,
    stoneRx,
    stoneRy,
    stoneContour
  )
  const stoneCssClipPath = cssSilhouetteClipPath(config.shape, stoneContour)
  const granuleDots = isBeaded
    ? buildGranulePoints(
        config.shape,
        cx,
        cy,
        stoneRx,
        stoneRy,
        granuleOffset,
        granuleCount,
        stoneContour,
        config.style
      )
    : []
  const clawAngles =
    clawCount === 8
      ? [34, 52, 128, 146, 214, 232, 308, 326]
      : clawCount === 6
        ? [30, 90, 150, 210, 270, 330]
        : [45, 135, 225, 315]
  const clawPoints = isClaw
    ? clawAngles.map((deg) => {
        const rad = (deg * Math.PI) / 180
        const [ox, oy] = outlinePoint(
          config.shape,
          rad,
          stoneRx,
          stoneRy,
          0.9 * scaleUnit,
          stoneContour
        )
        return { cx: cx + ox, cy: cy - oy, angle: -deg }
      })
    : []

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="On-finger proportion and skin-tone studio"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/65 p-3 backdrop-blur-sm sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-sm border border-rule bg-bg text-ink shadow-2xl">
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

        <div className="grid sm:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
          {/* Photorealistic Studio Hand & Live Ring Composite */}
          <div className="relative flex items-center justify-center bg-[#e8e2d7] p-4 sm:border-r sm:border-rule sm:p-5">
            <div className="relative aspect-[4/5] w-full max-w-[332px] overflow-hidden rounded-sm shadow-[0_12px_32px_rgb(28_24_19/0.16)]">
              {/* Real photographed studio hand plate */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={skin.photo}
                alt={`${skin.label} hand studio reference`}
                className="h-full w-full select-none object-cover"
              />

              {/* Layer A: Realistic multiply skin shadows + curved metallic band + bezel/halo backing */}
              <svg
                viewBox={`0 0 ${stageW} ${stageH}`}
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <filter id="hand-band-shadow" x="-30%" y="-60%" width="160%" height="240%">
                    <feGaussianBlur stdDeviation="2.4" />
                  </filter>
                  <filter id="hand-head-shadow" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="3.4" />
                  </filter>
                  <linearGradient id="hand-band-cyl" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={metalPalette.edge} />
                    <stop offset="10%" stopColor={metalPalette.dark} />
                    <stop offset="24%" stopColor={metalPalette.highlight} />
                    <stop offset="38%" stopColor={metalPalette.light} />
                    <stop offset="56%" stopColor={metalPalette.mid} />
                    <stop offset="76%" stopColor={metalPalette.light} />
                    <stop offset="90%" stopColor={metalPalette.dark} />
                    <stop offset="100%" stopColor={metalPalette.edge} />
                  </linearGradient>
                  <linearGradient id="hand-bezel-grad" x1="12%" y1="8%" x2="88%" y2="92%">
                    <stop offset="0%" stopColor={metalPalette.highlight} />
                    <stop offset="26%" stopColor={metalPalette.light} />
                    <stop offset="58%" stopColor={metalPalette.mid} />
                    <stop offset="86%" stopColor={metalPalette.dark} />
                    <stop offset="100%" stopColor={metalPalette.edge} />
                  </linearGradient>
                  <radialGradient id="hand-granule-grad" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stopColor={metalPalette.highlight} />
                    <stop offset="38%" stopColor={metalPalette.light} />
                    <stop offset="74%" stopColor={metalPalette.mid} />
                    <stop offset="100%" stopColor={metalPalette.edge} />
                  </radialGradient>
                  <clipPath id="hand-opal-clip" clipPathUnits="objectBoundingBox">
                    <path d={normalizedClipPath} />
                  </clipPath>
                </defs>

                {/* Soft skin contact shadow hugging underneath the arched band */}
                <path
                  d={bandWrapPath}
                  transform="translate(1.2, 3.2)"
                  fill={skin.shadowTint}
                  fillOpacity={skin.shadowOpacity}
                  filter="url(#hand-band-shadow)"
                  style={{ mixBlendMode: 'multiply' }}
                />

                {/* Soft directional cast shadow under the bezel & opal falling bottom-right */}
                <path
                  d={headShadowPath}
                  fill={skin.shadowTint}
                  fillOpacity={skin.shadowOpacity * 0.92}
                  filter="url(#hand-head-shadow)"
                  style={{ mixBlendMode: 'multiply' }}
                />

                {/* Curved 3D-shaded metallic ring band */}
                <path
                  d={bandWrapPath}
                  fill="url(#hand-band-cyl)"
                  stroke={metalPalette.edge}
                  strokeOpacity="0.45"
                  strokeWidth="0.65"
                />

                {/* Bench finish surface treatment on the band */}
                {metalFinish === 'polished' && (
                  <path
                    d={bandHighlightLine}
                    fill="none"
                    stroke={metalPalette.highlight}
                    strokeOpacity="0.68"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                )}
                {metalFinish === 'satin' && (
                  <path
                    d={bandWrapPath}
                    fill={metalPalette.light}
                    fillOpacity="0.16"
                    stroke="none"
                  />
                )}
                {metalFinish === 'hammered' &&
                  hammeredOffsets.map((offset, idx) => (
                    <ellipse
                      key={idx}
                      cx={cx + offset}
                      cy={cy + (idx % 2 === 0 ? -1.0 : 1.0)}
                      rx={Math.max(2.6, Math.min(3.8, fingerWidthPx * 0.056))}
                      ry={Math.max(1.6, bandHeightPx * 0.24)}
                      fill={idx % 2 === 0 ? metalPalette.highlight : metalPalette.dark}
                      fillOpacity={idx % 2 === 0 ? 0.36 : 0.24}
                    />
                  ))}

                {/* Oxidised or bright recess backing for granulated halo styles */}
                {isBeaded && (
                  <path
                    d={haloBackingPath}
                    fill={recessFinish === 'bright' ? metalPalette.mid : '#1d1915'}
                    stroke={metalPalette.edge}
                    strokeOpacity="0.55"
                    strokeWidth="0.7"
                  />
                )}

                {/* Sculpted outer bezel wall */}
                <path
                  d={bezelOuterPath}
                  fill="url(#hand-bezel-grad)"
                  stroke={metalPalette.edge}
                  strokeOpacity="0.55"
                  strokeWidth="0.7"
                />

                {/* Inner bezel seat recess */}
                {!isClaw && (
                  <path
                    d={bezelInnerSeatPath}
                    fill={recessFinish === 'bright' ? metalPalette.dark : '#1a1612'}
                  />
                )}

                {/* 3D spherical solder granules around beaded halo styles */}
                {granuleDots.map((dot, idx) => (
                  <circle
                    key={idx}
                    cx={dot.cx}
                    cy={dot.cy}
                    r={granuleRadius.toFixed(2)}
                    fill="url(#hand-granule-grad)"
                    stroke={metalPalette.edge}
                    strokeOpacity="0.48"
                    strokeWidth="0.45"
                  />
                ))}
              </svg>

              {/* Layer B: Real photographed Australian opal clipped cleanly to stone silhouette */}
              <div
                data-hand-finger={finger.id}
                data-hand-skin={skin.id}
                data-hand-band-bounds={`${bandLeft.toFixed(1)},${bandRight.toFixed(1)}`}
                className="pointer-events-none absolute overflow-hidden"
                style={{
                  left: `${((cx - stoneRx) / stageW) * 100}%`,
                  top: `${((cy - stoneRy) / stageH) * 100}%`,
                  width: `${(stoneWidthPx / stageW) * 100}%`,
                  height: `${(stoneHeightPx / stageH) * 100}%`,
                  clipPath: stoneCssClipPath ?? 'url(#hand-opal-clip)',
                }}
              >
                <OpalFaceImage
                  opal={displayOpal}
                  placement={opalPlacementFromConfig(config)}
                  alt=""
                  clipToStone={false}
                  sizes="120px"
                  className="h-full w-full"
                />
              </div>

              {/* Layer C: Curved crystal cabochon dome glass reflection, bezel seat depth & claw tips */}
              <svg
                viewBox={`0 0 ${stageW} ${stageH}`}
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="hand-opal-rim-depth" cx="50%" cy="50%" r="54%">
                    <stop offset="66%" stopColor="#000000" stopOpacity="0" />
                    <stop offset="92%" stopColor="#120f0b" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#120f0b" stopOpacity="0.48" />
                  </radialGradient>
                  <linearGradient id="hand-dome-gloss" x1="15%" y1="8%" x2="72%" y2="76%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.56" />
                    <stop offset="28%" stopColor="#ffffff" stopOpacity="0.2" />
                    <stop offset="56%" stopColor="#ffffff" stopOpacity="0" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
                  </linearGradient>
                </defs>

                {/* Subtle seated rim depth so stone sits inside the bezel cup */}
                <path d={stoneOverlayPath} fill="url(#hand-opal-rim-depth)" />

                {/* Curved softbox dome specular sheen matching upper-left daylight */}
                <ellipse
                  cx={cx - stoneRx * 0.24}
                  cy={cy - stoneRy * 0.28}
                  rx={stoneRx * 0.48}
                  ry={stoneRy * 0.34}
                  transform={`rotate(-22 ${cx - stoneRx * 0.24} ${cy - stoneRy * 0.28})`}
                  fill="url(#hand-dome-gloss)"
                />
                <ellipse
                  cx={cx - stoneRx * 0.32}
                  cy={cy - stoneRy * 0.36}
                  rx={stoneRx * 0.16}
                  ry={stoneRy * 0.09}
                  transform={`rotate(-24 ${cx - stoneRx * 0.32} ${cy - stoneRy * 0.36})`}
                  fill="#ffffff"
                  fillOpacity="0.52"
                />

                {/* Sculpted claw prongs wrapping over the stone edge */}
                {clawPoints.map((pt) => (
                  <ellipse
                    key={pt.angle}
                    cx={pt.cx}
                    cy={pt.cy}
                    rx={clawRx.toFixed(2)}
                    ry={clawRy.toFixed(2)}
                    transform={`rotate(${pt.angle} ${pt.cx} ${pt.cy})`}
                    fill="url(#hand-granule-grad)"
                    stroke={metalPalette.edge}
                    strokeOpacity="0.6"
                    strokeWidth="0.55"
                  />
                ))}
              </svg>

              {/* Subtle bottom caption pill inside photo frame */}
              <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                <span className="rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-medium tracking-[0.04em] text-bg backdrop-blur-sm">
                  {finger.label} · {sizeRow.diameterMm} mm
                </span>
                <span className="rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-medium tabular-nums text-bg backdrop-blur-sm">
                  {widthMm} × {lengthMm} mm opal
                </span>
              </div>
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
                          'inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium',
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

              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
                  Placement finger
                </p>
                <div role="group" aria-label="Placement finger" className="mt-2 grid grid-cols-3 gap-1.5">
                  {HAND_FINGER_LABELS.map((item) => {
                    const active = item.id === fingerId
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFingerId(item.id)}
                        className={cn(
                          'inline-flex min-h-9 items-center justify-center rounded-full border px-2.5 text-xs font-medium transition-colors',
                          active
                            ? 'border-ink bg-ink text-bg'
                            : 'border-rule bg-bg text-ink hover:border-rule-2'
                        )}
                      >
                        {item.id === 'ring' ? 'Ring' : item.id === 'middle' ? 'Middle' : 'Index'}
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
