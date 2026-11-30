'use client'

import Image from 'next/image'
import type { ComponentProps, MouseEvent } from 'react'
import { useRef, useState } from 'react'
import {
  computePlacedPhotoCrop,
  constrainPhotoPlacementRotation,
  getPhotoPlacementForSourcePoint,
  getPhotoPlacementScaleMax,
  rotationCoverScale,
} from '@/lib/custom-builder/photo-crop'
import {
  getBuilderOpalPhotoSamplingDimensions,
  type BuilderOpalPhotoSource,
} from '@/lib/custom-builder/opal-photo-source'
import { cn } from '@/lib/utils'
import type { OpalPlacement } from './config'

export interface OpalCropNavigatorProps {
  className?: string
  helpId?: string
  onChange: (placement: OpalPlacement) => void
  onSourceError: (source: BuilderOpalPhotoSource) => void
  placement: OpalPlacement
  source: BuilderOpalPhotoSource
  stoneAspect: number
}

export function OpalCropNavigator({
  className,
  helpId,
  onChange,
  onSourceError,
  placement,
  source: photoSource,
  stoneAspect,
}: OpalCropNavigatorProps) {
  const imageFrame = useRef<HTMLSpanElement>(null)
  const [imageSize, setImageSize] = useState<{ height: number; url: string; width: number }>()
  const currentImageSize = imageSize?.url === photoSource.url ? imageSize : undefined
  const focus = photoSource.crop ?? { focalX: 0.5, focalY: 0.5, rotation: 0, zoom: 1 }
  const samplingSize = currentImageSize
    ? getBuilderOpalPhotoSamplingDimensions(photoSource, currentImageSize, stoneAspect)
    : undefined
  const baseZoom = focus.zoom
  const baseRotation = focus.rotation ?? 0
  const scaleMax = getPhotoPlacementScaleMax(baseZoom, stoneAspect, baseRotation)
  const canNavigate = Boolean(currentImageSize && samplingSize && scaleMax > 1)
  const displayedScale = Math.min(placement.opalScale, scaleMax)
  const displayedRotation = constrainPhotoPlacementRotation(
    stoneAspect,
    baseZoom,
    displayedScale,
    placement.opalRotation,
    baseRotation
  )
  const crop = samplingSize
    ? computePlacedPhotoCrop(samplingSize.width, samplingSize.height, stoneAspect, focus, {
        ...placement,
        opalRotation: displayedRotation,
        opalScale: displayedScale,
      })
    : undefined
  const sourceAspect = currentImageSize
    ? photoSource.kind === 'canonical-face'
      ? stoneAspect
      : currentImageSize.width / currentImageSize.height
    : 1
  const selectionRotation = baseRotation + displayedRotation
  const selectionCoverScale = rotationCoverScale(stoneAspect, selectionRotation)
  const selection = crop
    ? {
        height: crop.height / selectionCoverScale,
        left: crop.left + crop.width / 2 - crop.width / selectionCoverScale / 2,
        top: crop.top + crop.height / 2 - crop.height / selectionCoverScale / 2,
        width: crop.width / selectionCoverScale,
      }
    : undefined
  const imageFrameStyle =
    sourceAspect >= 1
      ? { height: `${100 / sourceAspect}%`, width: '100%' }
      : { height: '100%', width: `${sourceAspect * 100}%` }

  const handleLoad: ComponentProps<typeof Image>['onLoad'] = (event) =>
    setImageSize({
      height: event.currentTarget.naturalHeight,
      url: photoSource.url,
      width: event.currentTarget.naturalWidth,
    })

  const handleError: ComponentProps<typeof Image>['onError'] = () => {
    if (photoSource.kind === 'canonical-face') onSourceError(photoSource)
  }

  function chooseSourcePoint(event: MouseEvent<HTMLButtonElement>) {
    if (!samplingSize || !canNavigate) return
    const bounds = imageFrame.current?.getBoundingClientRect()
    if (!bounds) return
    if (bounds.width <= 0 || bounds.height <= 0) return
    const sourceX = event.detail === 0 ? 0.5 : (event.clientX - bounds.left) / bounds.width
    const sourceY = event.detail === 0 ? 0.5 : (event.clientY - bounds.top) / bounds.height
    const opalScale = placement.opalScale > 1 ? displayedScale : Math.min(scaleMax, 1.15)
    const opalRotation = constrainPhotoPlacementRotation(
      stoneAspect,
      baseZoom,
      opalScale,
      placement.opalRotation,
      baseRotation
    )

    onChange(
      getPhotoPlacementForSourcePoint(
        samplingSize.width,
        samplingSize.height,
        stoneAspect,
        focus,
        { ...placement, opalRotation, opalScale },
        sourceX,
        sourceY
      )
    )
  }

  return (
    <button
      type="button"
      data-testid="opal-source-map"
      disabled={!canNavigate}
      aria-label="Choose a colour from the complete source photo"
      aria-describedby={helpId}
      onClick={chooseSourcePoint}
      className={cn(
        'grid h-24 w-28 shrink-0 place-items-center overflow-hidden rounded-sm border border-bg/20 bg-ink/70 p-1.5 shadow-inner transition-colors hover:border-plinth/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plinth disabled:cursor-default disabled:opacity-70',
        className
      )}
    >
      <span
        ref={imageFrame}
        className="relative block overflow-hidden rounded-[2px] bg-bg/10"
        style={imageFrameStyle}
      >
        <Image
          src={photoSource.url}
          alt=""
          draggable={false}
          fill
          loading="eager"
          sizes="112px"
          className="select-none object-fill"
          onError={handleError}
          onLoad={handleLoad}
        />
        {selection && (
          <span
            aria-hidden="true"
            data-testid="opal-source-map-selection"
            className="absolute border-2 border-[#81dde7] bg-[#81dde7]/10 shadow-[0_0_0_1px_rgb(0_0_0/0.75),0_0_8px_rgb(129_221_231/0.65)]"
            style={{
              height: `${selection.height * 100}%`,
              left: `${selection.left * 100}%`,
              top: `${selection.top * 100}%`,
              transform: `rotate(${-selectionRotation}deg)`,
              width: `${selection.width * 100}%`,
            }}
          >
            <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-[#81dde7]" />
          </span>
        )}
      </span>
    </button>
  )
}
