'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Hand, Pause, Play, Rotate3D, Sun } from 'lucide-react'
import type { RingRenderModelSelection } from '@/lib/custom-builder/ring-render-model'
import { cn } from '@/lib/utils'
import type { BuilderOpal, RingConfig } from './config'
import { opalPhotoFitLabel, opalPlacementFromConfig } from './config'
import { OpalFaceImage } from './OpalFaceImage'
import { RingScene } from './RingScene'
import type { RingView } from './RingScene'
import {
  studioBackdropList,
  studioBackdropPresets,
  type MetalFinishId,
  type StudioBackdropId,
} from './procedural-textures'

interface RingPreviewProps {
  config: RingConfig
  description: string
  metalFinish?: MetalFinishId
  reference: {
    image: string
    name: string
  }
  renderModel: RingRenderModelSelection
  selectedOpal?: BuilderOpal
}

function supportsWebGl(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

const views: readonly { accessibleLabel: string; id: RingView; label: string }[] = [
  { id: 'three-quarter', label: '3/4', accessibleLabel: 'Three-quarter view' },
  { id: 'front', label: 'Top', accessibleLabel: 'Top view' },
  { id: 'profile', label: 'Profile', accessibleLabel: 'Profile view' },
]

const backdropShortLabels: Record<StudioBackdropId, string> = {
  gallery: 'Gallery',
  slate: 'Slate',
  daylight: 'Sunlit',
}

const usToAuRingSize: Record<number, string> = {
  4: 'H',
  4.5: 'I',
  5: 'J½',
  5.5: 'K½',
  6: 'L½',
  6.5: 'M½',
  7: 'N½',
  7.5: 'O½',
  8: 'P½',
  8.5: 'Q½',
  9: 'R½',
  9.5: 'S½',
  10: 'T½',
  10.5: 'U½',
  11: 'V½',
  11.5: 'W½',
  12: 'X½',
  12.5: 'Y½',
  13: 'Z+1',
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

function OnFingerProportionCard({
  config,
  selectedOpal,
  onClose,
}: {
  config: RingConfig
  selectedOpal?: BuilderOpal
  onClose: () => void
}) {
  const innerDiameterMm = Number((14.9 + (config.size - 4) * 0.815).toFixed(1))
  const auLetter = usToAuRingSize[config.size] ?? 'N½'
  const { widthMm, lengthMm, measured } = getStoneMmDimensions(config, selectedOpal)

  // Render at 2.8 px per mm inside a 120×110 SVG viewport
  const pxPerMm = 2.8
  const fingerWidthPx = Math.min(72, Math.max(42, innerDiameterMm * pxPerMm))
  const stoneRx = Math.min(28, Math.max(8, (widthMm * pxPerMm) / 2))
  const stoneRy = Math.min(34, Math.max(8, (lengthMm * pxPerMm) / 2))
  const bandHeightPx = config.band === 'chunky' ? 9 : 6

  return (
    <div
      role="region"
      aria-label="On-finger proportion guide"
      className="pointer-events-auto w-60 rounded-sm border border-rule bg-bg/95 p-3 text-ink shadow-md backdrop-blur sm:w-64"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
          On-finger scale
        </p>
        <button
          type="button"
          onClick={onClose}
          className="text-[11px] font-medium text-ink-2 underline decoration-ink-3 underline-offset-4 hover:text-ink"
        >
          Hide
        </button>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <svg
          viewBox="0 0 112 104"
          className="h-24 w-24 shrink-0 rounded-sm border border-rule bg-plinth/70"
          aria-hidden="true"
        >
          {/* Tapered finger silhouette */}
          <path
            d={`M ${56 - fingerWidthPx / 2} 104 L ${56 - fingerWidthPx / 2 + 2} 28 Q ${56 - fingerWidthPx / 2 + 3} 10 56 10 Q ${56 + fingerWidthPx / 2 - 3} 10 ${56 + fingerWidthPx / 2 - 2} 28 L ${56 + fingerWidthPx / 2} 104 Z`}
            fill="#e4d6c4"
            stroke="#c6b49e"
            strokeWidth="1.2"
          />
          {/* Subtle fingernail contour */}
          <rect
            x={56 - fingerWidthPx * 0.28}
            y="14"
            width={fingerWidthPx * 0.56}
            height="14"
            rx="6"
            fill="#efe4d6"
            stroke="#d4c3ad"
            strokeWidth="0.9"
          />
          {/* Ring band */}
          <rect
            x={56 - fingerWidthPx / 2 - 2}
            y={64 - bandHeightPx / 2}
            width={fingerWidthPx + 4}
            height={bandHeightPx}
            rx="2"
            fill={config.metal.includes('gold') && config.metal !== 'white-gold' ? '#c8a661' : '#b7b9bd'}
            stroke="#444038"
            strokeWidth="0.8"
          />
          {/* Bezel outer seat */}
          <ellipse
            cx="56"
            cy="64"
            rx={stoneRx + 2.5}
            ry={stoneRy + 2.5}
            fill={config.metal.includes('gold') && config.metal !== 'white-gold' ? '#d4b36d' : '#c8cacd'}
            stroke="#3a3630"
            strokeWidth="0.9"
          />
          {/* Opal cabochon footprint */}
          <ellipse
            cx="56"
            cy="64"
            rx={stoneRx}
            ry={stoneRy}
            fill={selectedOpal?.visual.bodyColour ?? '#1c4252'}
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="0.8"
          />
          <ellipse
            cx={56 - stoneRx * 0.25}
            cy={64 - stoneRy * 0.28}
            rx={stoneRx * 0.35}
            ry={stoneRy * 0.22}
            fill="#ffffff"
            fillOpacity="0.32"
          />
        </svg>
        <div className="min-w-0 space-y-1 text-[11px] leading-4 text-ink-2">
          <p className="font-medium text-ink">
            US {config.size} · AU {auLetter}
          </p>
          <p>Inside band: {innerDiameterMm} mm</p>
          <p>
            Stone: {widthMm} × {lengthMm} mm
          </p>
          <p className="text-[10px] text-ink-3">
            {measured ? 'Measured stone proportions' : 'Estimated guide proportions'}
          </p>
        </div>
      </div>
    </div>
  )
}

export function RingPreview({
  config,
  description,
  metalFinish = 'polished',
  reference,
  renderModel,
  selectedOpal,
}: RingPreviewProps) {
  const [webGlAvailable, setWebGlAvailable] = useState<boolean | null>(null)
  const [motionEnabled, setMotionEnabled] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [zoomEnabled, setZoomEnabled] = useState(false)
  const [view, setView] = useState<RingView>('three-quarter')
  const [previewSource, setPreviewSource] = useState<'concept' | 'reference'>('concept')
  const [studioBackdrop, setStudioBackdrop] = useState<StudioBackdropId>('gallery')
  const [lightAngle, setLightAngle] = useState(0)
  const [showLightControl, setShowLightControl] = useState(false)
  const [showScaleGuide, setShowScaleGuide] = useState(false)
  const [snapshotStatus, setSnapshotStatus] = useState('')
  const [failedAssetKey, setFailedAssetKey] = useState<string>()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas
  }, [])

  const approvedAssetFitKey =
    renderModel.kind === 'asset' && selectedOpal
      ? JSON.stringify([
          renderModel.variant.asset.sha256,
          renderModel.variant.id,
          config.style,
          config.shape,
          config.metal,
          config.size,
          selectedOpal.id,
          selectedOpal.visual.dimensionsMm,
          selectedOpal.visual.contour,
        ])
      : undefined
  const approvedAssetFailed = failedAssetKey === approvedAssetFitKey

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = window.matchMedia('(min-width: 640px)')
    setPrefersReducedMotion(media.matches)
    setMotionEnabled(false)
    setWebGlAvailable(supportsWebGl())
    setZoomEnabled(desktop.matches)
    const updateMotion = () => {
      setPrefersReducedMotion(media.matches)
      if (media.matches) setMotionEnabled(false)
    }
    media.addEventListener('change', updateMotion)
    const updateZoom = () => setZoomEnabled(desktop.matches)
    desktop.addEventListener('change', updateZoom)
    return () => {
      media.removeEventListener('change', updateMotion)
      desktop.removeEventListener('change', updateZoom)
    }
  }, [])

  const handleSaveSnapshot = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      const dataUrl = canvas.toDataURL('image/png')
      const anchor = document.createElement('a')
      anchor.href = dataUrl
      anchor.download = `good-opal-${config.style}-${config.metal}.png`
      anchor.click()
      setSnapshotStatus('Studio PNG saved')
      window.setTimeout(() => setSnapshotStatus(''), 2400)
    } catch {
      setSnapshotStatus('Could not save snapshot')
      window.setTimeout(() => setSnapshotStatus(''), 2400)
    }
  }, [config.metal, config.style])

  const backdropPreset = studioBackdropPresets[studioBackdrop]
  const sizeLabel = selectedOpal?.visual.dimensionsMm
    ? selectedOpal.visual.dimensionEvidence === 'maker-measured'
      ? 'Shown at measured size'
      : 'Shown at listed size'
    : undefined
  const previewCaption = !selectedOpal
    ? undefined
    : selectedOpal.visual.canonicalFace ||
        (selectedOpal.visual.textureCrop && selectedOpal.visual.photoFit === 'reviewed')
      ? sizeLabel
      : selectedOpal.visual.textureCrop
        ? 'Colour from the listing photo · shape is a guide'
        : selectedOpal.selectionKind === 'individual'
          ? 'Shape and colour are a guide'
          : selectedOpal.selectionKind === 'specimen'
            ? 'Specimen · we confirm at consultation whether it can be set'
            : 'Multi-stone listing · the preview shows a representative stone'

  return (
    <div
      className="relative h-[40svh] min-h-[17.5rem] w-full min-w-0 overflow-hidden text-bg transition-colors duration-300 sm:aspect-[5/4] sm:h-auto sm:min-h-0 lg:aspect-auto lg:h-full [&_canvas]:touch-pan-y"
      style={{ backgroundColor: backdropPreset.canvasBackground }}
    >
      {previewSource === 'reference' ? (
        <div className="absolute inset-0 bg-[#11110f]">
          <Image
            src={reference.image}
            alt={`${reference.name}, sold Good Opal Co ring reference`}
            fill
            priority
            className="object-contain"
            sizes="(max-width: 1024px) 100vw, 58vw"
          />
        </div>
      ) : webGlAvailable ? (
        <RingScene
          config={config}
          selectedOpal={selectedOpal}
          allowMotion={motionEnabled}
          approvedAssetResetKey={approvedAssetFitKey}
          lightAngle={lightAngle}
          metalFinish={metalFinish}
          onCanvasReady={handleCanvasReady}
          onContextLost={() => setWebGlAvailable(false)}
          onApprovedAssetFailure={
            approvedAssetFitKey ? () => setFailedAssetKey(approvedAssetFitKey) : undefined
          }
          reduceMotion={prefersReducedMotion}
          renderModel={renderModel}
          backdrop={studioBackdrop}
          view={view}
          zoomEnabled={zoomEnabled}
        />
      ) : (
        <div className="absolute inset-0">
          {webGlAvailable === false && (
            <>
              <Image
                src={reference.image}
                alt={`${reference.name}, sold Good Opal Co ring reference`}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 62vw"
              />
              <p className="absolute inset-x-4 bottom-4 max-w-md rounded-sm bg-ink p-3 text-xs leading-5 text-bg sm:inset-x-6 sm:bottom-6">
                Showing our sold {reference.name}. The 3D view needs WebGL, which is off in this
                browser (often the hardware acceleration setting). Your choices still go with your
                enquiry.
              </p>
            </>
          )}
        </div>
      )}

      <p className="sr-only">{description}</p>

      {/* Top HUD: single responsive flex row so pills never collide on narrow mobile viewports */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2 sm:inset-x-5 sm:top-5">
        <div
          role="group"
          aria-label="Preview source"
          className="pointer-events-auto flex rounded-full border border-bg/20 bg-ink/95 p-1 shadow-sm backdrop-blur"
        >
          <button
            type="button"
            onClick={() => setPreviewSource('concept')}
            aria-pressed={previewSource === 'concept'}
            className="min-h-10 whitespace-nowrap rounded-full px-3 text-xs font-medium text-bg/75 transition-colors hover:text-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth aria-pressed:bg-bg aria-pressed:text-ink sm:min-h-11"
          >
            3D concept
          </button>
          <button
            type="button"
            onClick={() => setPreviewSource('reference')}
            aria-label="Sold ring reference"
            aria-pressed={previewSource === 'reference'}
            className="min-h-10 whitespace-nowrap rounded-full px-3 text-xs font-medium text-bg/75 transition-colors hover:text-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth aria-pressed:bg-bg aria-pressed:text-ink sm:min-h-11"
          >
            Sold ring
          </button>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          {previewSource === 'concept' && webGlAvailable && (
            <div
              role="group"
              aria-label="Ring preview angle"
              className="pointer-events-auto flex rounded-full border border-bg/20 bg-ink/95 p-1 shadow-sm backdrop-blur"
            >
              {views.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setView(option.id)}
                  aria-label={option.accessibleLabel}
                  aria-pressed={view === option.id}
                  className="min-h-10 min-w-10 whitespace-nowrap rounded-full px-2.5 text-xs font-medium text-bg/75 transition-colors hover:text-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth aria-pressed:bg-bg aria-pressed:text-ink sm:min-h-11 sm:min-w-11 sm:px-3"
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
          <span className="rounded-full bg-bg/92 px-3 py-1 text-[11px] font-medium text-ink shadow-sm">
            {previewSource === 'reference' || webGlAvailable === false
              ? 'Sold reference'
              : renderModel.makerApproved && !approvedAssetFailed
                ? 'Maker-approved model'
                : 'Concept'}
          </span>
        </div>
      </div>

      {/* Optional On-Finger Proportion Guide card */}
      {previewSource === 'concept' && webGlAvailable && showScaleGuide && (
        <div className="pointer-events-none absolute left-3 top-[4.5rem] z-10 sm:left-5 sm:top-20">
          <OnFingerProportionCard
            config={config}
            selectedOpal={selectedOpal}
            onClose={() => setShowScaleGuide(false)}
          />
        </div>
      )}

      {previewSource === 'reference' ? (
        <div className="absolute inset-x-3 bottom-3 z-10 rounded-sm bg-ink p-3 sm:inset-x-5 sm:bottom-5 sm:p-4">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-bg">
            Physical design reference
          </p>
          <p className="mt-1 font-serif text-lg text-bg">{reference.name}</p>
          <p className="mt-1 text-xs leading-5 text-bg/70">
            Sold-ring photo for construction and proportion. Your selected opal changes the final
            fit and scale.
          </p>
        </div>
      ) : webGlAvailable ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-col gap-2 sm:inset-x-5 sm:bottom-5">
          {showLightControl && (
            <div className="pointer-events-auto ml-auto flex items-center gap-3 rounded-full border border-bg/20 bg-ink/95 px-4 py-2 text-xs text-bg shadow-md backdrop-blur">
              <Sun aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-plinth" />
              <label htmlFor="studio-light-angle" className="whitespace-nowrap font-medium">
                Light sweep
              </label>
              <input
                id="studio-light-angle"
                type="range"
                min={-65}
                max={65}
                step={1}
                value={lightAngle}
                onChange={(event) => setLightAngle(Number(event.target.value))}
                aria-label="Studio light sweep angle"
                className="h-1.5 w-28 cursor-pointer accent-plinth sm:w-36"
              />
              <span className="w-8 text-right tabular-nums text-bg/80">{lightAngle}°</span>
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-2">
            {selectedOpal ? (
              <div className="pointer-events-auto hidden max-w-[54%] items-center gap-3 rounded-sm bg-ink/95 p-2.5 text-bg shadow-sm backdrop-blur sm:flex">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center xl:h-24 xl:w-24">
                  <OpalFaceImage
                    opal={selectedOpal}
                    placement={opalPlacementFromConfig(config)}
                    alt=""
                    clipToStone={selectedOpal.selectionKind === 'individual'}
                    sizes="96px"
                    className={
                      selectedOpal.selectionKind === 'individual'
                        ? 'h-full w-auto'
                        : 'h-full w-auto rounded-sm'
                    }
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-plinth">
                    {selectedOpal.selectionKind === 'individual'
                      ? opalPhotoFitLabel(selectedOpal)
                      : 'Selected listing photo'}
                  </p>
                  <p className="line-clamp-1 text-xs font-medium leading-4 text-bg">
                    {selectedOpal.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-bg/75">
                    {selectedOpal.stoneTypeLabel}
                    {selectedOpal.weight ? ` · ${selectedOpal.weight} ct` : ''}
                  </p>
                  {selectedOpal.visual.dimensionsMm && (
                    <p className="mt-0.5 text-[11px] text-bg/75">
                      {selectedOpal.visual.dimensionsMm.width} ×{' '}
                      {selectedOpal.visual.dimensionsMm.length} ×{' '}
                      {selectedOpal.visual.dimensionsMm.depth} mm
                    </p>
                  )}
                  {selectedOpal.selectionKind === 'individual' &&
                    !selectedOpal.visual.dimensionsMm && (
                      <p className="mt-0.5 text-[11px] text-bg/75">
                        Size estimated · confirmed at consultation
                      </p>
                    )}
                  {previewCaption && (
                    <p className="mt-0.5 text-[11px] leading-4 text-bg/60">{previewCaption}</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="pointer-events-auto hidden items-center gap-2 rounded-full bg-bg/90 px-3 py-1.5 text-xs text-ink shadow-sm md:flex">
                <Rotate3D aria-hidden="true" className="h-3.5 w-3.5" /> Drag to rotate · scroll to
                zoom
              </p>
            )}

            <div className="pointer-events-auto ml-auto flex flex-wrap items-center justify-end gap-1.5">
              {/* Studio backdrop lighting switcher */}
              <div
                role="group"
                aria-label="Studio lighting"
                className="flex rounded-full border border-bg/20 bg-ink/95 p-1 shadow-sm backdrop-blur"
              >
                {studioBackdropList.map((preset) => {
                  const active = studioBackdrop === preset.id
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setStudioBackdrop(preset.id)}
                      aria-label={`${preset.label} lighting`}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth',
                        active ? 'bg-bg text-ink' : 'text-bg/75 hover:text-bg'
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/25"
                        style={{ backgroundColor: preset.canvasBackground }}
                      />
                      <span className="hidden sm:inline">{backdropShortLabels[preset.id]}</span>
                    </button>
                  )
                })}
              </div>

              {/* Light sweep toggle */}
              <button
                type="button"
                onClick={() => setShowLightControl((current) => !current)}
                aria-label="Inspect play-of-colour light angle"
                aria-pressed={showLightControl}
                title="Sweep overhead light to inspect opal flash"
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-bg/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth sm:h-11 sm:w-11',
                  showLightControl
                    ? 'bg-bg text-ink'
                    : 'bg-ink/95 text-bg/85 hover:text-bg'
                )}
              >
                <Sun aria-hidden="true" className="h-4 w-4" />
              </button>

              {/* On-finger scale toggle */}
              <button
                type="button"
                onClick={() => setShowScaleGuide((current) => !current)}
                aria-label="Toggle on-finger proportion guide"
                aria-pressed={showScaleGuide}
                title="Compare stone size on finger"
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-bg/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth sm:h-11 sm:w-11',
                  showScaleGuide
                    ? 'bg-bg text-ink'
                    : 'bg-ink/95 text-bg/85 hover:text-bg'
                )}
              >
                <Hand aria-hidden="true" className="h-4 w-4" />
              </button>

              {/* PNG snapshot download */}
              <button
                type="button"
                onClick={handleSaveSnapshot}
                aria-label="Save studio ring snapshot"
                title="Save studio PNG snapshot"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-bg/20 bg-ink/95 text-bg/85 transition-colors hover:text-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth sm:h-11 sm:w-11"
              >
                <Camera aria-hidden="true" className="h-4 w-4" />
              </button>

              {/* Turntable motion */}
              <button
                type="button"
                onClick={() => setMotionEnabled((current) => !current)}
                disabled={prefersReducedMotion}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-bg/25 bg-ink/95 px-3 text-xs font-medium text-bg transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth disabled:cursor-not-allowed disabled:opacity-55 sm:min-h-11 sm:px-3.5"
                aria-pressed={motionEnabled}
              >
                {motionEnabled ? (
                  <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                <span className="sr-only xl:not-sr-only">
                  {prefersReducedMotion
                    ? 'Motion reduced'
                    : motionEnabled
                      ? 'Pause motion'
                      : 'Play motion'}
                </span>
              </button>
            </div>
          </div>

          {snapshotStatus && (
            <p
              role="status"
              aria-live="polite"
              className="pointer-events-none ml-auto rounded-full bg-ink/95 px-3 py-1 text-[11px] font-medium text-bg shadow-sm"
            >
              {snapshotStatus}
            </p>
          )}
        </div>
      ) : null}
    </div>
  )
}
