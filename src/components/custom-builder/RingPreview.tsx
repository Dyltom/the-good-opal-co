'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Hand, Pause, Play, RefreshCw, Rotate3D, Sun } from 'lucide-react'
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
  type BandWidthId,
  type EngravingFontId,
  type MetalFinishId,
  type RecessFinishId,
  type StudioBackdropId,
} from './procedural-textures'
import { AtelierHandPreviewModal, exportAtelierSpecCardPng } from './RingStudioTools'

interface RingPreviewProps {
  bandWidth?: BandWidthId
  config: RingConfig
  description: string
  engravingFont?: EngravingFontId
  engravingText?: string
  estimateLabel?: string
  metalFinish?: MetalFinishId
  onCanvasReady?: (canvas: HTMLCanvasElement) => void
  onSelectMetal?: (metal: RingConfig['metal']) => void
  onViewChange?: (view: RingView) => void
  recessFinish?: RecessFinishId
  reference: {
    image: string
    name: string
  }
  renderModel: RingRenderModelSelection
  selectedOpal?: BuilderOpal
  view?: RingView
}

interface WebGlCapability {
  supported: boolean
  lowPower: boolean
}

function detectWebGlSupport(): WebGlCapability {
  try {
    const canvas = document.createElement('canvas')
    const gl = (canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null
    if (!gl) {
      return { supported: false, lowPower: false }
    }
    const maxTextureSize =
      typeof gl.getParameter === 'function' ? Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096) : 4096
    const coarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches
    const deviceMemory =
      typeof navigator !== 'undefined' && 'deviceMemory' in navigator
        ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8)
        : 8
    const lowPower = maxTextureSize <= 4096 || (coarsePointer && deviceMemory <= 4)

    // Immediately release the probe context so Safari/iOS WebKit never exhausts context slots
    const loseExt =
      typeof gl.getExtension === 'function' ? gl.getExtension('WEBGL_lose_context') : null
    loseExt?.loseContext()

    return { supported: true, lowPower }
  } catch {
    return { supported: false, lowPower: false }
  }
}

const views: readonly { accessibleLabel: string; id: RingView; label: string }[] = [
  { id: 'three-quarter', label: '3/4', accessibleLabel: 'Three-quarter view' },
  { id: 'front', label: 'Top', accessibleLabel: 'Top view' },
  { id: 'profile', label: 'Profile', accessibleLabel: 'Profile view' },
  { id: 'macro', label: 'Loupe', accessibleLabel: 'Macro 10x loupe close-up view' },
  { id: 'inside', label: 'Inside', accessibleLabel: 'Inside band and engraving view' },
]

const backdropShortLabels: Record<StudioBackdropId, string> = {
  gallery: 'Gallery',
  slate: 'Slate',
  daylight: 'Sunlit',
}

export function RingPreview({
  bandWidth = 'classic',
  config,
  description,
  engravingFont = 'serif',
  engravingText = '',
  estimateLabel,
  metalFinish = 'polished',
  onCanvasReady,
  onSelectMetal,
  onViewChange,
  recessFinish = 'patina',
  reference,
  renderModel,
  selectedOpal,
  view: controlledView,
}: RingPreviewProps) {
  const [webGlAvailable, setWebGlAvailable] = useState<boolean | null>(null)
  const [lowPowerMode, setLowPowerMode] = useState(false)
  const [canvasMountKey, setCanvasMountKey] = useState(0)
  const [motionEnabled, setMotionEnabled] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [zoomEnabled, setZoomEnabled] = useState(false)
  const [internalView, setInternalView] = useState<RingView>('three-quarter')
  const [previewSource, setPreviewSource] = useState<'concept' | 'reference'>('concept')
  const [studioBackdrop, setStudioBackdrop] = useState<StudioBackdropId>('gallery')
  const [lightAngle, setLightAngle] = useState(0)
  const [showLightControl, setShowLightControl] = useState(false)
  const [showHandStudio, setShowHandStudio] = useState(false)
  const [snapshotStatus, setSnapshotStatus] = useState('')
  const [failedAssetKey, setFailedAssetKey] = useState<string>()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const activeView = controlledView ?? internalView
  const setView = useCallback(
    (next: RingView) => {
      setInternalView(next)
      onViewChange?.(next)
    },
    [onViewChange]
  )

  const handleCanvasReady = useCallback(
    (canvas: HTMLCanvasElement) => {
      canvasRef.current = canvas
      onCanvasReady?.(canvas)
    },
    [onCanvasReady]
  )

  const handleReloadWebGl = useCallback(() => {
    const capability = detectWebGlSupport()
    setLowPowerMode(capability.lowPower)
    setWebGlAvailable(capability.supported)
    setCanvasMountKey((current) => current + 1)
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
    const capability = detectWebGlSupport()
    setPrefersReducedMotion(media.matches)
    setMotionEnabled(false)
    setWebGlAvailable(capability.supported)
    setLowPowerMode(capability.lowPower)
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
      const saved = exportAtelierSpecCardPng({
        bandWidth,
        canvas,
        config,
        description,
        engravingText,
        estimateLabel,
        metalFinish,
        recessFinish,
        selectedOpal,
      })
      setSnapshotStatus(saved ? 'Atelier spec card saved' : 'Could not save spec card')
      window.setTimeout(() => setSnapshotStatus(''), 2600)
    } catch {
      setSnapshotStatus('Could not save spec card in this browser')
      window.setTimeout(() => setSnapshotStatus(''), 2600)
    }
  }, [
    bandWidth,
    config,
    description,
    engravingText,
    estimateLabel,
    metalFinish,
    recessFinish,
    selectedOpal,
  ])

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
          key={canvasMountKey}
          bandWidth={bandWidth}
          config={config}
          selectedOpal={selectedOpal}
          allowMotion={motionEnabled}
          approvedAssetResetKey={approvedAssetFitKey}
          engravingFont={engravingFont}
          engravingText={engravingText}
          lightAngle={lightAngle}
          lowPowerMode={lowPowerMode}
          metalFinish={metalFinish}
          onCanvasReady={handleCanvasReady}
          onContextLost={() => setWebGlAvailable(false)}
          onContextRestored={() => setWebGlAvailable(true)}
          onApprovedAssetFailure={
            approvedAssetFitKey ? () => setFailedAssetKey(approvedAssetFitKey) : undefined
          }
          recessFinish={recessFinish}
          reduceMotion={prefersReducedMotion}
          renderModel={renderModel}
          backdrop={studioBackdrop}
          view={activeView}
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
              <div className="absolute inset-x-4 bottom-4 max-w-md space-y-2.5 rounded-sm bg-ink/95 p-3.5 text-xs leading-5 text-bg shadow-lg backdrop-blur sm:inset-x-6 sm:bottom-6">
                <p>
                  Showing our sold {reference.name}. The 3D view needs WebGL, which is off or paused
                  in this browser (often the hardware acceleration setting). Your choices still go
                  with your enquiry.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleReloadWebGl}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-bg px-3 text-[11px] font-medium text-ink transition-colors hover:bg-plinth"
                  >
                    <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                    Reload 3D studio
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHandStudio(true)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-bg/30 px-3 text-[11px] font-medium text-bg transition-colors hover:border-bg"
                  >
                    <Hand aria-hidden="true" className="h-3.5 w-3.5" />
                    Preview on hand (2D)
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <p className="sr-only">{description}</p>

      {/* Top HUD: compact responsive flex row so pills never collide on narrow mobile viewports */}
      <div className="pointer-events-none absolute inset-x-2 top-2.5 z-10 flex items-start justify-between gap-1.5 sm:inset-x-5 sm:top-5 sm:gap-2">
        <div
          role="group"
          aria-label="Preview source"
          className="pointer-events-auto flex rounded-full border border-bg/20 bg-ink/95 p-0.5 shadow-sm backdrop-blur sm:p-1"
        >
          <button
            type="button"
            onClick={() => setPreviewSource('concept')}
            aria-pressed={previewSource === 'concept'}
            className={cn(
              'min-h-9 whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth sm:min-h-11 sm:px-3 sm:text-xs',
              previewSource === 'concept' ? 'bg-bg text-ink' : 'text-bg/75 hover:text-bg'
            )}
          >
            3D concept
          </button>
          <button
            type="button"
            onClick={() => setPreviewSource('reference')}
            aria-label="Sold ring reference"
            aria-pressed={previewSource === 'reference'}
            className={cn(
              'min-h-9 whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth sm:min-h-11 sm:px-3 sm:text-xs',
              previewSource === 'reference' ? 'bg-bg text-ink' : 'text-bg/75 hover:text-bg'
            )}
          >
            Sold ring
          </button>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          {previewSource === 'concept' && webGlAvailable && (
            <div
              role="group"
              aria-label="Ring preview angle"
              className="pointer-events-auto flex max-w-[218px] overflow-x-auto rounded-full border border-bg/20 bg-ink/95 p-0.5 shadow-sm backdrop-blur sm:max-w-none sm:p-1"
            >
              {views.map((option) => {
                const isActiveView = activeView === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setView(option.id)}
                    aria-label={option.accessibleLabel}
                    aria-pressed={isActiveView}
                    className={cn(
                      'min-h-9 shrink-0 whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth sm:min-h-11 sm:min-w-11 sm:px-3 sm:text-xs',
                      isActiveView ? 'bg-bg text-ink' : 'text-bg/75 hover:text-bg'
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          )}
          <span
            className={cn(
              'rounded-full border border-ink/10 bg-bg/95 px-3 py-1 text-[11px] font-medium text-ink shadow-sm',
              previewSource === 'concept' && webGlAvailable !== false && 'hidden sm:inline-flex'
            )}
          >
            {previewSource === 'reference' || webGlAvailable === false
              ? 'Sold reference'
              : renderModel.makerApproved && !approvedAssetFailed
                ? 'Maker-approved model'
                : 'Concept'}
          </span>
        </div>
      </div>

      {/* Interactive Atelier On-Hand & Skin-Tone Studio Modal (works even when WebGL is off!) */}
      {showHandStudio && (
        <AtelierHandPreviewModal
          bandWidth={bandWidth}
          config={config}
          metalFinish={metalFinish}
          onClose={() => setShowHandStudio(false)}
          onSelectMetal={onSelectMetal}
          recessFinish={recessFinish}
          selectedOpal={selectedOpal}
        />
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
                        className={cn(
                          'h-2.5 w-2.5 shrink-0 rounded-full ring-1',
                          active ? 'ring-ink/40' : 'ring-bg/60'
                        )}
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
                title="Sweep overhead light to inspect rolling opal flash"
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-bg/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth sm:h-11 sm:w-11',
                  showLightControl ? 'bg-bg text-ink' : 'bg-ink/95 text-bg/85 hover:text-bg'
                )}
              >
                <Sun aria-hidden="true" className="h-4 w-4" />
              </button>

              {/* On-finger skin-tone studio toggle */}
              <button
                type="button"
                onClick={() => setShowHandStudio((current) => !current)}
                aria-label="Toggle on-finger proportion guide"
                aria-pressed={showHandStudio}
                title="Preview real scale & skin tones on hand"
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-bg/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth sm:h-11 sm:w-11',
                  showHandStudio ? 'bg-bg text-ink' : 'bg-ink/95 text-bg/85 hover:text-bg'
                )}
              >
                <Hand aria-hidden="true" className="h-4 w-4" />
              </button>

              {/* Branded Atelier Spec Card PNG export */}
              <button
                type="button"
                onClick={handleSaveSnapshot}
                aria-label="Save studio ring snapshot"
                title="Download branded Atelier Spec Card PNG"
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
