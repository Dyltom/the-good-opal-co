'use client'

import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { useId, useMemo, useRef, useState } from 'react'
import { Move, RotateCcw, RotateCw, ScanSearch, SlidersHorizontal, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  constrainPhotoPlacementRotation,
  getPhotoPlacementRotationBounds,
  getPhotoPlacementScaleMax,
} from '@/lib/custom-builder/photo-crop'
import { getBuilderOpalPhotoSource } from '@/lib/custom-builder/opal-photo-source'
import type { BuilderOpal, OpalPlacement, RingConfig } from './config'
import { defaultOpalPlacement, ringStyleGeometryProfiles } from './config'
import { OpalCropNavigator } from './OpalCropNavigator'
import { OpalFaceImage } from './OpalFaceImage'
import {
  applyHandmadeBeadVariation,
  coalesceOverlappingHaloBeads,
  cssSilhouetteClipPath,
  evenlySpacedOutlinePoints,
  fuseContactingHaloBeads,
  getRenderedStoneAspect,
  getSolderGrainTone,
  getStyleBeadCount,
} from './geometry'

interface OpalPlacementEditorProps {
  onChange: (placement: OpalPlacement) => void
  opal: BuilderOpal
  placement: OpalPlacement
  metal: RingConfig['metal']
  style: RingConfig['style']
}

interface DragState extends OpalPlacement {
  height: number
  pointerId: number
  width: number
  x: number
  y: number
}

const limits = {
  position: 0.45,
  scaleMin: 1,
} as const

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value))
}

function roundPlacement(value: number): number {
  return Math.round(value * 1000) / 1000
}

function formatPosition(value: number, axis: 'horizontal' | 'vertical'): string {
  const amount = Math.round(clamp((Math.abs(value) / limits.position) * 100, 0, 100))
  if (amount === 0) return 'Centred'
  const direction =
    axis === 'horizontal' ? (value > 0 ? 'right' : 'left') : value > 0 ? 'down' : 'up'
  return `${amount}% ${direction}`
}

function silhouetteClass(shape: BuilderOpal['visual']['silhouette']): string {
  if (shape === 'round') return 'rounded-full'
  if (shape === 'cushion') return 'rounded-[22%]'
  return shape === 'pear' || shape === 'heart' ? '' : 'rounded-[50%]'
}

const metalColours: Record<RingConfig['metal'], string> = {
  'sterling-silver': '#d6d8db',
  '9ct-gold': '#d6cbb0',
  '14k-gold': '#d8c593',
  '18k-gold': '#dcc07a',
  'white-gold': '#dddad2',
  'rose-gold': '#d4b1a4',
  platinum: '#cfd3d8',
}

const metalGradient =
  'linear-gradient(135deg, rgb(255 255 255 / 0.78) 0%, transparent 42%, rgb(255 255 255 / 0.3) 70%, rgb(0 0 0 / 0.24) 100%)'

const styleLabels: Record<RingConfig['style'], string> = {
  aurora: 'Aurora halo',
  coral: 'Coral clean bezel',
  gemini: 'Gemini clean bezel',
  'sun-moon': 'Sun & Moon beaded trim',
  crown: 'Crown claw setting',
  dewdrop: 'Dewdrop claw setting',
  horizon: 'Horizon wide-band bezel',
  shell: 'Shell fine bezel',
}

function RangeControl({
  disabled = false,
  label,
  max,
  min,
  onChange,
  step,
  value,
  valueText,
}: {
  disabled?: boolean
  label: string
  max: number
  min: number
  onChange: (value: number) => void
  step: number
  value: number
  valueText: string
}) {
  return (
    <label className="grid gap-2 text-xs font-medium text-ink">
      <span className="flex items-center justify-between gap-3">
        {label}
        <output className="font-normal tabular-nums text-ink-2">{valueText}</output>
      </span>
      <input
        type="range"
        aria-label={label}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-11 w-full cursor-pointer accent-ink disabled:cursor-not-allowed disabled:opacity-45"
      />
    </label>
  )
}

export function OpalPlacementEditor({
  metal,
  onChange,
  opal,
  placement,
  style,
}: OpalPlacementEditorProps) {
  const sourceMapHelpId = useId()
  const cropViewport = useRef<HTMLDivElement>(null)
  const drag = useRef<DragState | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [failedCanonicalUrl, setFailedCanonicalUrl] = useState<string>()
  const preferredPhotoSource = getBuilderOpalPhotoSource(opal)
  const photoSource =
    preferredPhotoSource.kind === 'canonical-face' &&
    failedCanonicalUrl === preferredPhotoSource.url
      ? {
          crop: opal.visual.textureCrop,
          kind: 'listing-photo' as const,
          url: opal.imageUrl,
        }
      : preferredPhotoSource
  const hasExactContour = Boolean(opal.visual.contour)
  const hasPhotoTracedContour = hasExactContour && opal.visual.contourEvidence === 'photo-traced'
  const hasMeasurements = Boolean(opal.visual.dimensionsMm)
  const sourceReviewLabel =
    photoSource.kind === 'canonical-face'
      ? 'Rectified stone face'
      : hasPhotoTracedContour
        ? 'Reviewed crop + traced outline'
        : hasExactContour
          ? 'Reviewed crop + supported outline'
          : 'Reviewed colour crop'
  const outlineDescription = hasPhotoTracedContour
    ? 'its traced stone outline'
    : hasExactContour
      ? 'its reviewed supported silhouette'
      : hasMeasurements
        ? 'a measured supported outline'
        : 'a supported outline preview'
  const baseZoom = photoSource.crop?.zoom ?? 1
  const stoneAspect = getRenderedStoneAspect({ shape: opal.visual.silhouette }, opal)
  const baseRotation = photoSource.crop?.rotation ?? 0
  const scaleMax = getPhotoPlacementScaleMax(baseZoom, stoneAspect, baseRotation)
  const displayedScale = Math.min(placement.opalScale, scaleMax)
  const rotationBounds = useMemo(
    () => getPhotoPlacementRotationBounds(stoneAspect, baseZoom, baseRotation, displayedScale),
    [baseRotation, baseZoom, displayedScale, stoneAspect]
  )
  const displayedRotation = constrainPhotoPlacementRotation(
    stoneAspect,
    baseZoom,
    displayedScale,
    placement.opalRotation,
    baseRotation
  )
  const hasPositionRange = scaleMax > limits.scaleMin
  const canAdjustPosition = hasPositionRange && displayedScale > limits.scaleMin
  const isDefaultPlacement =
    placement.opalPositionX === defaultOpalPlacement.opalPositionX &&
    placement.opalPositionY === defaultOpalPlacement.opalPositionY &&
    placement.opalScale === defaultOpalPlacement.opalScale &&
    placement.opalRotation === defaultOpalPlacement.opalRotation
  const clipPath = cssSilhouetteClipPath(opal.visual.silhouette, opal.visual.contour)
  const bezelPadding = style === 'coral' ? 'p-[7px]' : style === 'gemini' ? 'p-[5px]' : 'p-[4px]'
  const seatPadding = style === 'coral' ? 'p-[3px]' : style === 'gemini' ? 'p-px' : 'p-[2px]'
  const haloPoints = useMemo(() => {
    if (style !== 'aurora' && style !== 'sun-moon') return []

    const profile = ringStyleGeometryProfiles[style]
    const halfWidth = 0.5
    const halfHeight = halfWidth / stoneAspect
    const count = getStyleBeadCount(
      style,
      opal.visual.silhouette,
      halfWidth,
      halfHeight,
      opal.visual.contour
    )
    const varied = applyHandmadeBeadVariation(
      evenlySpacedOutlinePoints(
        opal.visual.silhouette,
        halfWidth,
        halfHeight,
        profile.haloOffset,
        count,
        profile.haloPhase,
        style,
        opal.visual.contour
      ),
      profile.beadVariation,
      profile.beadFlattening,
      profile.beadAsymmetry
    )
    const beads = fuseContactingHaloBeads(
      coalesceOverlappingHaloBeads(varied, profile.beadRadius),
      profile.beadRadius,
      profile.beadMinimumOverlap,
      profile.beadTangentialStretchMax
    )

    return beads.map(({ key, rotation, size, stretchX, stretchY, x, y }) => ({
      key,
      left: Number((50 + (x / halfWidth) * 50).toFixed(4)),
      rotation: Number(((rotation * 180) / Math.PI).toFixed(3)),
      scaleX: Number((size * stretchX).toFixed(4)),
      scaleY: Number((size * stretchY).toFixed(4)),
      tone: getSolderGrainTone(key, true),
      top: Number((50 - (y / halfHeight) * 50).toFixed(4)),
      width: Number(((profile.beadRadius / halfWidth) * 100).toFixed(4)),
    }))
  }, [opal.visual.contour, opal.visual.silhouette, stoneAspect, style])

  function update<K extends keyof OpalPlacement>(key: K, value: OpalPlacement[K]) {
    onChange({ ...placement, [key]: value })
  }

  function startFraming() {
    const opalScale = Math.min(scaleMax, 1.15)
    onChange({
      ...placement,
      opalPositionX: 0,
      opalPositionY: 0,
      opalScale,
      opalRotation: constrainPhotoPlacementRotation(
        stoneAspect,
        baseZoom,
        opalScale,
        placement.opalRotation,
        baseRotation
      ),
    })
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canAdjustPosition || event.button !== 0) return
    const bounds =
      cropViewport.current?.getBoundingClientRect() ?? event.currentTarget.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      ...placement,
      height: bounds.height,
      pointerId: event.pointerId,
      width: bounds.width,
      x: event.clientX,
      y: event.clientY,
    }
    setIsDragging(true)
  }

  function moveDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || start.pointerId !== event.pointerId) return

    onChange({
      opalRotation: start.opalRotation,
      opalScale: start.opalScale,
      opalPositionX: roundPlacement(
        clamp(
          start.opalPositionX + ((event.clientX - start.x) / start.width) * limits.position * 2,
          -limits.position,
          limits.position
        )
      ),
      opalPositionY: roundPlacement(
        clamp(
          start.opalPositionY + ((event.clientY - start.y) / start.height) * limits.position * 2,
          -limits.position,
          limits.position
        )
      ),
    })
  }

  function stopDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId === event.pointerId) {
      drag.current = null
      setIsDragging(false)
    }
  }

  function nudge(event: KeyboardEvent<HTMLDivElement>) {
    if (!canAdjustPosition) return
    const delta = event.shiftKey ? 0.05 : 0.01
    const next = { ...placement }

    if (event.key === 'ArrowLeft') next.opalPositionX -= delta
    else if (event.key === 'ArrowRight') next.opalPositionX += delta
    else if (event.key === 'ArrowUp') next.opalPositionY -= delta
    else if (event.key === 'ArrowDown') next.opalPositionY += delta
    else return

    event.preventDefault()
    next.opalPositionX = roundPlacement(
      clamp(next.opalPositionX, -limits.position, limits.position)
    )
    next.opalPositionY = roundPlacement(
      clamp(next.opalPositionY, -limits.position, limits.position)
    )
    onChange(next)
  }

  return (
    <fieldset>
      <legend className="flex items-baseline gap-2 font-serif text-lg font-medium text-ink">
        <span
          aria-hidden="true"
          className="font-sans text-xs font-semibold tabular-nums text-accent"
        >
          04
        </span>
        Frame the colour
      </legend>
      <p className="mt-2 max-w-[62ch] text-xs leading-5 text-ink-2">
        Choose which part of the stone’s colour shows inside {outlineDescription}. The size and
        setting stay fixed.
      </p>

      <div
        data-testid="opal-placement-workbench"
        className="mt-4 overflow-hidden rounded-sm border border-rule bg-bg shadow-[0_10px_30px_rgb(31_30_25/0.06)]"
      >
        <div className="grid gap-5 bg-[#171714] p-4 text-bg sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-bg">
                Colour workbench
              </p>
              <p className="mt-1 line-clamp-2 text-balance text-sm text-bg/75">{opal.name}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <span className="rounded-full border border-bg/20 px-3 py-1 text-xs text-bg/75">
                {opal.visual.photoFit === 'reviewed' ? sourceReviewLabel : 'Auto-fitted colour'}
              </span>
              <span className="rounded-full border border-bg/20 px-3 py-1 text-xs text-bg/75">
                {styleLabels[style]}
              </span>
            </div>
          </div>

          <div className="relative grid min-h-[21rem] select-none place-items-center gap-4 overflow-hidden rounded-sm border border-bg/10 bg-ink/35 px-7 py-7 sm:min-h-[23rem] sm:px-9">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[12%] right-[12%] top-1/2 h-px -translate-y-1/2 bg-bg/10"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[12%] left-1/2 top-[12%] w-px -translate-x-1/2 bg-bg/10"
            />
            <div
              data-opal-placement-aperture
              role="group"
              tabIndex={hasPositionRange ? 0 : -1}
              aria-disabled={!hasPositionRange}
              aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
              aria-roledescription="opal photo crop"
              aria-label={`Adjust the photo crop for ${opal.name}. ${canAdjustPosition ? 'Drag the colour inside the fixed stone outline. Arrow keys nudge it; Shift plus an arrow makes a larger move.' : hasPositionRange ? 'Increase zoom before moving the colour inside the fixed stone outline.' : 'This source photo already uses the closest safe fit.'} Horizontal ${formatPosition(placement.opalPositionX, 'horizontal')}, vertical ${formatPosition(placement.opalPositionY, 'vertical')}.`}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={stopDrag}
              onPointerCancel={stopDrag}
              onLostPointerCapture={stopDrag}
              onKeyDown={nudge}
              className={cn(
                'group relative z-10 mx-auto w-[68%] max-w-[15rem] touch-none drop-shadow-[0_20px_28px_rgb(0_0_0/0.55)] focus-visible:outline-none sm:w-[58%]',
                isDragging
                  ? 'cursor-grabbing'
                  : canAdjustPosition
                    ? 'cursor-grab'
                    : 'cursor-default'
              )}
              style={{
                aspectRatio: 1 / opal.visual.aspectRatio,
              }}
            >
              {haloPoints.length > 0 && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {haloPoints.map(({ key, left, rotation, scaleX, scaleY, tone, top, width }) => (
                    <span
                      key={key}
                      data-opal-halo-grain={style}
                      className={cn(
                        'absolute aspect-square -translate-x-1/2 -translate-y-1/2 border border-black/20 shadow-[inset_1px_1px_2px_rgb(255_255_255/0.38),0_2px_4px_rgb(0_0_0/0.42)]',
                        style === 'aurora' ? 'rounded-[44%]' : 'rounded-full'
                      )}
                      style={{
                        backgroundColor: metalColours[metal],
                        backgroundImage: metalGradient,
                        left: `${left}%`,
                        top: `${top}%`,
                        filter: `brightness(${tone.toFixed(3)})`,
                        transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${scaleX}, ${scaleY})`,
                        width: `${width}%`,
                      }}
                    />
                  ))}
                </span>
              )}
              <div
                className={cn(
                  'absolute inset-0 bg-ink shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25),0_12px_30px_rgb(0_0_0/0.5)] group-focus-visible:drop-shadow-[0_0_6px_rgb(129_221_231/0.95)]',
                  bezelPadding,
                  silhouetteClass(opal.visual.silhouette)
                )}
                style={{
                  backgroundColor: metalColours[metal],
                  backgroundImage: metalGradient,
                  clipPath,
                }}
              >
                <div
                  data-opal-setting-seat={style}
                  className={cn(
                    'relative h-full w-full bg-[#252622]',
                    seatPadding,
                    silhouetteClass(opal.visual.silhouette)
                  )}
                  style={{ clipPath }}
                >
                  <div
                    ref={cropViewport}
                    data-opal-placement-crop-viewport
                    className={cn(
                      'relative h-full w-full overflow-hidden bg-ink',
                      silhouetteClass(opal.visual.silhouette)
                    )}
                    style={{ clipPath }}
                  >
                    <OpalFaceImage
                      opal={opal}
                      source={photoSource}
                      onSourceError={({ url }) => setFailedCanonicalUrl(url)}
                      placement={{
                        ...placement,
                        opalRotation: displayedRotation,
                        opalScale: displayedScale,
                      }}
                      alt=""
                      eager
                      sizes="360px"
                      className="h-full w-full"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        'pointer-events-none absolute inset-0 z-10 transition-opacity',
                        isDragging
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-75 group-focus-visible:opacity-100'
                      )}
                    >
                      <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-bg/45" />
                      <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-bg/45" />
                      <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-bg/70 bg-ink/25" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
            {hasPositionRange && !canAdjustPosition ? (
              <button
                type="button"
                onClick={startFraming}
                className="relative z-20 inline-flex min-h-11 items-center gap-2 rounded-full border border-bg/20 bg-ink px-4 text-xs font-medium text-bg transition-colors hover:border-bg/45 hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth"
              >
                <Move aria-hidden="true" className="h-3.5 w-3.5" /> Start framing colour
              </button>
            ) : (
              <output
                aria-live="polite"
                className="pointer-events-none relative z-20 inline-flex max-w-full items-center justify-center gap-1.5 rounded-full border border-bg/15 bg-ink px-3 py-2 text-center text-xs leading-4 text-bg/85"
              >
                <Move aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                {canAdjustPosition ? (
                  <span>
                    <span className="hidden sm:inline">
                      {isDragging ? 'Framing colour' : 'Drag colour inside outline'} ·{' '}
                    </span>
                    {formatPosition(placement.opalPositionX, 'horizontal')} ·{' '}
                    {formatPosition(placement.opalPositionY, 'vertical')}
                  </span>
                ) : (
                  'Closest safe source fit'
                )}
              </output>
            )}
          </div>

          <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-4 rounded-sm border border-bg/10 bg-ink/35 p-3 sm:gap-5 sm:p-4">
            <OpalCropNavigator
              helpId={sourceMapHelpId}
              onChange={onChange}
              onSourceError={({ url }) => setFailedCanonicalUrl(url)}
              placement={placement}
              source={photoSource}
              stoneAspect={stoneAspect}
            />
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-plinth">
                <ScanSearch aria-hidden="true" className="h-4 w-4" /> Source map
              </p>
              <p id={sourceMapHelpId} className="mt-1.5 text-xs leading-5 text-bg/70">
                {hasPositionRange
                  ? 'Tap any colour in the complete source image to centre it. The framed box shows the sampled footprint sent to the ring; drag above for fine adjustment.'
                  : 'This source already uses its closest safe fit. The framed box shows the sampled footprint sent to the ring.'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-5">
          <RangeControl
            label="Zoom"
            min={limits.scaleMin}
            max={scaleMax}
            step={0.05}
            value={displayedScale}
            valueText={`${displayedScale.toFixed(2)}×`}
            disabled={scaleMax <= limits.scaleMin}
            onChange={(value) =>
              onChange({
                ...placement,
                opalScale: value,
                opalRotation: constrainPhotoPlacementRotation(
                  stoneAspect,
                  baseZoom,
                  value,
                  placement.opalRotation,
                  baseRotation
                ),
                ...(placement.opalScale <= limits.scaleMin || value === limits.scaleMin
                  ? { opalPositionX: 0, opalPositionY: 0 }
                  : {}),
              })
            }
          />
          <div className="grid gap-2">
            <span className="text-xs font-medium text-ink">Colour orientation</span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                aria-label="Rotate opal colour left"
                disabled={displayedRotation <= rotationBounds.min}
                onClick={() =>
                  update(
                    'opalRotation',
                    clamp(displayedRotation - 15, rotationBounds.min, rotationBounds.max)
                  )
                }
                className="grid min-h-11 place-items-center rounded-sm border border-rule text-ink transition-colors hover:border-rule-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
              </button>
              <output
                className="grid min-h-11 place-items-center rounded-sm bg-bg text-sm tabular-nums text-ink"
                aria-label={`Rotation ${displayedRotation}`}
              >
                {Math.round(displayedRotation)}°
              </output>
              <button
                type="button"
                aria-label="Rotate opal colour right"
                disabled={displayedRotation >= rotationBounds.max}
                onClick={() =>
                  update(
                    'opalRotation',
                    clamp(displayedRotation + 15, rotationBounds.min, rotationBounds.max)
                  )
                }
                className="grid min-h-11 place-items-center rounded-sm border border-rule text-ink transition-colors hover:border-rule-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCw aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>

          <details className="group border-t border-rule pt-3 sm:col-span-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden">
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4" /> Fine position
              <span className="ml-auto text-xs font-normal text-ink-2 group-open:hidden">
                Optional
              </span>
            </summary>
            <div className="grid gap-x-5 gap-y-3 pb-2 pt-3 sm:grid-cols-2">
              <RangeControl
                disabled={!canAdjustPosition}
                label="Horizontal"
                min={-limits.position}
                max={limits.position}
                step={0.01}
                value={placement.opalPositionX}
                valueText={formatPosition(placement.opalPositionX, 'horizontal')}
                onChange={(value) => onChange({ ...placement, opalPositionX: value })}
              />
              <RangeControl
                disabled={!canAdjustPosition}
                label="Vertical"
                min={-limits.position}
                max={limits.position}
                step={0.01}
                value={placement.opalPositionY}
                valueText={formatPosition(placement.opalPositionY, 'vertical')}
                onChange={(value) => onChange({ ...placement, opalPositionY: value })}
              />
              <RangeControl
                label="Rotation"
                min={rotationBounds.min}
                max={rotationBounds.max}
                step={5}
                value={displayedRotation}
                valueText={`${Math.round(displayedRotation)}°`}
                disabled={rotationBounds.min === 0 && rotationBounds.max === 0}
                onChange={(value) => update('opalRotation', value)}
              />
            </div>
          </details>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-3 sm:col-span-2">
            <p className="max-w-[37ch] text-xs leading-4 text-ink-2">
              {hasPhotoTracedContour && hasMeasurements
                ? 'Traced outline and catalogue measurements shown. Your maker confirms final seat, stability, and yield.'
                : hasExactContour && hasMeasurements
                  ? 'Reviewed silhouette and catalogue measurements shown. Your maker confirms final seat, stability, and yield.'
                  : hasMeasurements
                    ? 'Catalogue measurements shown with a supported outline. Your maker confirms final seat, stability, and yield.'
                    : hasExactContour
                      ? 'Reviewed silhouette shown at normalized scale. Your maker confirms final measurements and seat.'
                      : 'Outline scale is normalized until measurements are verified. Your maker confirms final measurements and seat.'}
            </p>
            <button
              type="button"
              disabled={isDefaultPlacement}
              onClick={() => onChange(defaultOpalPlacement)}
              className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-2 underline decoration-ink-3 underline-offset-4 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:no-underline disabled:opacity-45"
            >
              <Undo2 aria-hidden="true" className="h-4 w-4" /> Reset photo crop
            </button>
          </div>
        </div>
      </div>
    </fieldset>
  )
}
