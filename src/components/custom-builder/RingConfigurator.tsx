'use client'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  ExternalLink,
  Eye,
  Layers,
  PenLine,
  RotateCcw,
  Ruler,
  Search,
  Share2,
} from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { getPhotoPlacementScaleMax } from '@/lib/custom-builder/photo-crop'
import { getBuilderOpalPhotoSource } from '@/lib/custom-builder/opal-photo-source'
import type { RingDesignRenderManifest } from '@/lib/custom-builder/ring-design-manifest'
import { selectRingRenderModel } from '@/lib/custom-builder/ring-render-model'
import { estimateRingPrice, formatWholeDollars } from '@/lib/custom-builder/pricing'
import type { MetalSpot } from '@/lib/custom-builder/pricing'
import {
  BezelRingIcon,
  ClawRingIcon,
  GranulatedHaloRingIcon,
  OpalCabochonIcon,
} from '@/components/icons/OpalIcons'
import {
  applyRingStyle,
  configWithOpal,
  defaultOpalPlacement,
  describeRingConfig,
  getRingStyleFit,
  metals,
  mergeRingConfigSearchParams,
  ringStyles,
  shapeForOpal,
} from './config'
import type { BuilderOpal, ConfigOption, RingConfig, RingStyleOption } from './config'
import { OpalFaceImage } from './OpalFaceImage'
import { OpalPlacementEditor } from './OpalPlacementEditor'
import { ViewerErrorBoundary } from './ViewerErrorBoundary'
import { getRenderedStoneAspect } from './geometry'
import type { RingView } from './RingScene'
import {
  bandWidthList,
  bandWidthPresets,
  metalFinishList,
  metalFinishPresets,
  recessFinishList,
  recessFinishPresets,
  type BandWidthId,
  type EngravingFontId,
  type MetalFinishId,
  type RecessFinishId,
} from './procedural-textures'
import {
  DesignCompareModal,
  getRingSizeInfo,
  RingSizeGuideModal,
  type SavedDesignConcept,
} from './RingStudioTools'

const RingPreview = dynamic(() => import('./RingPreview').then((module) => module.RingPreview), {
  ssr: false,
  loading: () => (
    <div className="h-[40svh] min-h-[17.5rem] animate-pulse bg-[#eae6de] sm:aspect-[5/4] sm:h-auto sm:min-h-0 lg:aspect-auto lg:h-full" />
  ),
})

interface RingConfiguratorProps {
  initialConfig: RingConfig
  metalSpot: MetalSpot
  opals: readonly BuilderOpal[]
  ringDesignManifests?: readonly RingDesignRenderManifest[]
  unavailableOpalRequested?: boolean
}

interface OptionGroupProps<K extends keyof RingConfig> {
  step: string
  note?: string
  label: string
  configKey: K
  options: readonly ConfigOption<Extract<RingConfig[K], string>>[]
  value: RingConfig[K]
  onChange: (key: K, value: RingConfig[K]) => void
}

const kindLabels: Record<BuilderOpal['selectionKind'], string> = {
  individual: 'Individual stone',
  assortment: 'Choose from set',
  parcel: 'Whole parcel',
  specimen: 'Specimen',
}

const metalSwatchGradients: Record<RingConfig['metal'], string> = {
  'sterling-silver':
    'radial-gradient(circle at 30% 28%, #ffffff 0%, #e4e7ec 42%, #adb4be 78%, #7b828d 100%)',
  '9ct-gold':
    'radial-gradient(circle at 30% 28%, #fff6dd 0%, #e7d19d 42%, #be9e5b 78%, #8f7236 100%)',
  '14k-gold':
    'radial-gradient(circle at 30% 28%, #fff5d1 0%, #e9c97a 42%, #bf9642 78%, #8c6922 100%)',
  '18k-gold':
    'radial-gradient(circle at 30% 28%, #fff2be 0%, #f0c95e 40%, #c69628 78%, #8e6712 100%)',
  'white-gold':
    'radial-gradient(circle at 30% 28%, #ffffff 0%, #ebece9 44%, #c2c5c1 78%, #8d918c 100%)',
  'rose-gold':
    'radial-gradient(circle at 30% 28%, #ffede4 0%, #e8b39c 42%, #c27f64 78%, #8d533d 100%)',
  platinum:
    'radial-gradient(circle at 30% 28%, #ffffff 0%, #dfe3e8 42%, #a8aeb8 78%, #737a84 100%)',
}

function designUrlForConfig(config: RingConfig): URL {
  const url = new URL(window.location.href)
  url.search = mergeRingConfigSearchParams(url.searchParams, config).toString()
  return url
}

function StepLegend({ step, children }: { step: string; children: ReactNode }) {
  return (
    <legend className="flex items-baseline gap-2 font-serif text-lg font-medium text-ink">
      <span aria-hidden="true" className="font-sans text-xs font-semibold text-accent">
        {step}
      </span>
      {children}
    </legend>
  )
}

function SettingBadgeIcon({ setting }: { setting: RingConfig['setting'] }) {
  if (setting === 'beaded') {
    return <GranulatedHaloRingIcon className="h-3.5 w-3.5" />
  }
  if (setting.startsWith('claw')) {
    return <ClawRingIcon className="h-3.5 w-3.5" />
  }
  return <BezelRingIcon className="h-3.5 w-3.5" />
}

function OptionGroup<K extends keyof RingConfig>({
  step,
  label,
  configKey,
  options,
  value,
  onChange,
  note,
}: OptionGroupProps<K>) {
  const selectedOption = options.find((option) => option.id === value)
  return (
    <fieldset>
      <StepLegend step={step}>{label}</StepLegend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.id === value
          const gradient =
            configKey === 'metal'
              ? metalSwatchGradients[option.id as RingConfig['metal']]
              : undefined
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(configKey, option.id as RingConfig[K])}
              className={cn(
                'inline-flex min-h-10 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm transition-[border-color,background-color,color,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 active:scale-[0.97]',
                selected
                  ? 'border-ink bg-ink text-bg'
                  : 'border-rule bg-bg text-ink hover:border-rule-2'
              )}
            >
              {option.colour && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-7 w-7 shrink-0 rounded-full shadow-[inset_0_-3px_6px_rgb(0_0_0/0.22),inset_0_2px_5px_rgb(255_255_255/0.65)]',
                    selected ? 'ring-1 ring-bg/45' : 'ring-1 ring-black/15'
                  )}
                  style={
                    gradient ? { backgroundImage: gradient } : { backgroundColor: option.colour }
                  }
                />
              )}
              {option.label}
            </button>
          )
        })}
      </div>
      {(selectedOption || note) && (
        <p className="mt-2.5 text-xs leading-5 text-ink-2">
          {selectedOption?.detail}
          {selectedOption && note ? '. ' : ''}
          {note}
        </p>
      )}
    </fieldset>
  )
}

function OpalPicker({
  opals,
  selectedId,
  onSelect,
  onClear,
}: {
  opals: readonly BuilderOpal[]
  selectedId?: string
  onSelect: (opal: BuilderOpal) => void
  onClear: () => void
}) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'all' | BuilderOpal['selectionKind']>(() => {
    const selected = opals.find((opal) => opal.id === selectedId)
    if (selected) return selected.selectionKind
    return opals.some((opal) => opal.selectionKind === 'individual') ? 'individual' : 'all'
  })
  const [visibleCount, setVisibleCount] = useState(12)
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase())
  const kindCounts = useMemo(
    () =>
      opals.reduce(
        (counts, opal) => ({
          ...counts,
          [opal.selectionKind]: counts[opal.selectionKind] + 1,
        }),
        { individual: 0, assortment: 0, parcel: 0, specimen: 0 }
      ),
    [opals]
  )
  const matchingOpals = useMemo(
    () =>
      opals.filter(
        (opal) =>
          (Boolean(deferredQuery) || kind === 'all' || opal.selectionKind === kind) &&
          (!deferredQuery ||
            `${opal.name} ${opal.stoneTypeLabel} ${opal.originLabel ?? ''}`
              .toLocaleLowerCase()
              .includes(deferredQuery))
      ),
    [deferredQuery, kind, opals]
  )
  const selectedIndex = matchingOpals.findIndex((opal) => opal.id === selectedId)
  const orderedOpals = useMemo(() => {
    if (selectedIndex <= 0) return matchingOpals
    const selected = matchingOpals[selectedIndex]
    return selected
      ? [selected, ...matchingOpals.filter((opal) => opal.id !== selected.id)]
      : matchingOpals
  }, [matchingOpals, selectedIndex])
  const visibleOpals = orderedOpals.slice(0, visibleCount)
  const remainingOpalCount = Math.max(0, matchingOpals.length - visibleCount)
  const nextOpalCount = Math.min(12, remainingOpalCount)

  useEffect(() => {
    setVisibleCount(12)
  }, [deferredQuery, kind])

  const selectedOpal = opals.find((opal) => opal.id === selectedId)

  if (opals.length === 0) {
    return (
      <div className="border-y border-rule py-5 text-sm leading-6 text-ink-2">
        Available loose opals could not be loaded. Continue with a visual stone guide and we will
        match a real opal during consultation.
      </div>
    )
  }

  return (
    <fieldset>
      <StepLegend step="03">Opal</StepLegend>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div className="relative">
          <label htmlFor="opal-search" className="sr-only">
            Search available opals
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
          />
          <input
            id="opal-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search type or origin"
            className="min-h-11 w-full rounded-full border border-rule bg-bg pl-9 pr-4 text-sm text-ink placeholder:text-ink-2 focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
          />
        </div>
        <div>
          <label htmlFor="opal-kind" className="sr-only">
            Filter available opals
          </label>
          <select
            id="opal-kind"
            value={kind}
            onChange={(event) =>
              setKind(event.target.value as 'all' | BuilderOpal['selectionKind'])
            }
            className="min-h-11 w-full max-w-[11rem] rounded-full border border-rule bg-bg px-3 text-sm text-ink focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
          >
            <option value="all">All listings ({opals.length})</option>
            <option value="individual">Individual stones ({kindCounts.individual})</option>
            <option value="assortment">Calibrated sets ({kindCounts.assortment})</option>
            <option value="parcel">Parcels ({kindCounts.parcel})</option>
            <option value="specimen">Specimens ({kindCounts.specimen})</option>
          </select>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-ink-2" aria-live="polite">
          {matchingOpals.length} {matchingOpals.length === 1 ? 'listing' : 'listings'} found
        </p>
        <button
          type="button"
          aria-pressed={!selectedId}
          onClick={onClear}
          className="inline-flex min-h-9 items-center rounded-full px-2 text-xs font-medium text-ink-2 underline decoration-ink-3 underline-offset-4 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-pressed:text-ink aria-pressed:no-underline"
        >
          Preview collection reference
        </button>
      </div>
      {matchingOpals.length === 0 ? (
        <div className="mt-3 border-y border-rule py-5 text-sm leading-6 text-ink-2">
          No available opals match those filters. Clear the search or choose another listing type.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5">
          {visibleOpals.map((opal) => {
            const selected = opal.id === selectedId
            return (
              <button
                key={opal.id}
                type="button"
                data-opal-id={opal.id}
                aria-pressed={selected}
                onClick={() => onSelect(opal)}
                title={`${opal.name} · ${formatCurrency(opal.price)} loose`}
                className={cn(
                  'group relative flex aspect-square items-center justify-center overflow-hidden rounded-sm border-2 bg-[#171714] p-2 transition-[border-color,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 active:scale-[0.96]',
                  selected ? 'border-bg' : 'border-transparent hover:border-bg/40'
                )}
              >
                <OpalFaceImage
                  opal={opal}
                  alt=""
                  clipToStone={opal.selectionKind === 'individual'}
                  sizes="96px"
                  className={cn(
                    'h-[82%] w-auto drop-shadow-[0_4px_10px_rgb(0_0_0/0.45)] transition-transform duration-300 ease-out group-hover:scale-[1.06]',
                    opal.selectionKind !== 'individual' && 'rounded-sm'
                  )}
                />
                <span className="sr-only">
                  {opal.name}, {opal.stoneTypeLabel}, {formatCurrency(opal.price)} loose.
                  {opal.selectionKind !== 'individual' && (
                    <span> Preview shows a representative stone</span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      )}
      {visibleCount < matchingOpals.length && (
        <button
          type="button"
          onClick={() => setVisibleCount((current) => current + 12)}
          className="mt-3 inline-flex min-h-10 items-center rounded-full border border-rule bg-bg px-4 text-xs font-medium text-ink transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Show {nextOpalCount} more {nextOpalCount === 1 ? 'opal' : 'opals'}
        </button>
      )}
      {selectedOpal && (
        <div className="mt-3 rounded-sm border border-rule bg-plinth/50 px-3.5 py-3">
          <p className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-accent">
            <OpalCabochonIcon className="h-3.5 w-3.5 shrink-0" />
            {kindLabels[selectedOpal.selectionKind]}
          </p>
          <p className="mt-1 text-sm font-medium leading-5">{selectedOpal.name}</p>
          <p className="mt-1 text-xs leading-5 text-ink-2">
            {selectedOpal.stoneTypeLabel} · {formatCurrency(selectedOpal.price)} loose
            {selectedOpal.visual.dimensionsMm
              ? ` · ${selectedOpal.visual.dimensionsMm.width} × ${selectedOpal.visual.dimensionsMm.length} × ${selectedOpal.visual.dimensionsMm.depth} mm`
              : selectedOpal.selectionKind === 'individual'
                ? ' · size estimated, confirmed at consultation'
                : ' · preview shows a representative stone'}
          </p>
          <Link
            href={`/store/${selectedOpal.slug}`}
            className="mt-1 inline-flex min-h-9 items-center gap-1.5 text-xs font-medium underline decoration-ink-3 underline-offset-4 hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            View selected loose opal <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </fieldset>
  )
}

function RingStylePicker({
  selectedOpal,
  value,
  onSelect,
}: {
  selectedOpal?: BuilderOpal
  value: RingConfig['style']
  onSelect: (style: RingStyleOption) => void
}) {
  const usesExactListingPhoto =
    selectedOpal?.selectionKind === 'individual' && Boolean(selectedOpal.visual.textureCrop)
  const mappingDescription = usesExactListingPhoto
    ? 'The preview uses this stone’s own photo.'
    : selectedOpal
      ? 'This multi-stone listing shows a representative stone.'
      : 'Choose an individual stone to see its own photo in the preview.'

  const selectedStyle = ringStyles.find((style) => style.id === value)
  const selectedFit = selectedOpal ? getRingStyleFit(value, selectedOpal) : undefined

  return (
    <fieldset>
      <StepLegend step="02">Design</StepLegend>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {ringStyles.map((style) => {
          const selected = style.id === value
          const fit = selectedOpal ? getRingStyleFit(style.id, selectedOpal) : undefined
          const incompatible = fit?.kind === 'incompatible'
          const fitBadge =
            fit?.kind === 'original'
              ? 'Reference shape'
              : fit?.kind === 'concept'
                ? 'Good fit'
                : fit?.kind === 'incompatible'
                  ? 'Not suitable'
                  : fit
                    ? 'Adapted'
                    : undefined
          return (
            <button
              key={style.id}
              type="button"
              aria-pressed={selected}
              disabled={incompatible}
              onClick={() => onSelect(style)}
              className="group min-w-0 text-left focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span
                className={cn(
                  'relative block aspect-square overflow-hidden rounded-sm border-2 bg-plinth transition-[border-color,transform] duration-200 ease-out group-focus-visible:ring-2 group-focus-visible:ring-accent group-focus-visible:ring-offset-2 group-enabled:group-active:scale-[0.96]',
                  selected
                    ? 'border-ink'
                    : 'border-transparent group-enabled:group-hover:border-rule'
                )}
              >
                <Image
                  src={style.referenceImage}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 22vw, 110px"
                  className="rounded-[2px] object-cover transition-transform duration-300 ease-out group-enabled:group-hover:scale-[1.05]"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-rule bg-bg/95 text-ink shadow-sm"
                >
                  <SettingBadgeIcon setting={style.setting} />
                </span>
              </span>
              <span className="mt-1.5 block truncate text-xs font-medium">{style.label}</span>
              {fitBadge && (
                <span
                  className={cn(
                    'block truncate text-[0.68rem] leading-4',
                    fit?.kind === 'original'
                      ? 'text-success'
                      : incompatible
                        ? 'text-ink-2 line-through'
                        : 'text-ink-2'
                  )}
                >
                  {fitBadge}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p className="mt-2.5 text-xs leading-5 text-ink-2">
        {selectedStyle ? `${selectedStyle.label}: ${selectedStyle.detail}.` : ''}{' '}
        {selectedFit ? `${selectedFit.label}. ` : ''}
        {mappingDescription} Each design is a photographed Good Opal Co ring; we confirm fit at your
        consultation.
      </p>
    </fieldset>
  )
}

export function RingConfigurator({
  initialConfig,
  metalSpot,
  opals,
  ringDesignManifests = [],
  unavailableOpalRequested = false,
}: RingConfiguratorProps) {
  const [config, setConfig] = useState(() => {
    const initialOpal = opals.find((opal) => opal.id === initialConfig.opalId)
    if (!initialOpal || getRingStyleFit(initialConfig.style, initialOpal).kind !== 'incompatible') {
      return initialConfig
    }
    const styled = applyRingStyle(initialConfig, initialOpal.visual.recommendedStyle)
    return { ...styled, shape: shapeForOpal(initialOpal) }
  })
  const [metalFinish, setMetalFinish] = useState<MetalFinishId>('polished')
  const [bandWidth, setBandWidth] = useState<BandWidthId>('classic')
  const [recessFinish, setRecessFinish] = useState<RecessFinishId>('patina')
  const [engravingText, setEngravingText] = useState('')
  const [engravingFont, setEngravingFont] = useState<EngravingFontId>('serif')
  const [previewView, setPreviewView] = useState<RingView>('three-quarter')
  const [showSizeGuide, setShowSizeGuide] = useState(false)
  const [savedDesigns, setSavedDesigns] = useState<SavedDesignConcept[]>([])
  const [showCompareModal, setShowCompareModal] = useState(false)
  const [shareStatus, setShareStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas
  }, [])

  const selectedOpal = useMemo(
    () => opals.find((opal) => opal.id === config.opalId),
    [config.opalId, opals]
  )
  const selectedPhotoSource = selectedOpal ? getBuilderOpalPhotoSource(selectedOpal) : undefined
  const hasEditableOpalPhoto = Boolean(
    selectedOpal?.selectionKind === 'individual' &&
    selectedOpal.visual.photoFit === 'reviewed' &&
    selectedPhotoSource?.crop
  )
  const selectedCrop = selectedPhotoSource?.crop
  const placementScaleMax = getPhotoPlacementScaleMax(
    selectedCrop?.zoom ?? 1,
    selectedOpal ? getRenderedStoneAspect({ shape: config.shape }, selectedOpal) : 1,
    selectedCrop?.rotation ?? 0
  )
  useEffect(() => {
    if (!selectedOpal || getRingStyleFit(config.style, selectedOpal).kind !== 'incompatible') return
    setConfig((current) => {
      const styled = applyRingStyle(current, selectedOpal.visual.recommendedStyle)
      return { ...styled, shape: shapeForOpal(selectedOpal) }
    })
  }, [config.style, selectedOpal])
  useEffect(() => {
    if (!hasEditableOpalPhoto) return
    setConfig((current) => {
      if (current.opalScale <= placementScaleMax) return current
      return {
        ...current,
        opalScale: placementScaleMax,
        ...(placementScaleMax === 1 ? { opalPositionX: 0, opalPositionY: 0 } : {}),
      }
    })
  }, [hasEditableOpalPhoto, placementScaleMax])
  const description = useMemo(
    () => describeRingConfig(config, selectedOpal?.name),
    [config, selectedOpal?.name]
  )
  const renderModel = useMemo(
    () =>
      selectRingRenderModel({
        config,
        manifest: ringDesignManifests.find((manifest) => manifest.style === config.style),
        opal: selectedOpal,
      }),
    [config, ringDesignManifests, selectedOpal]
  )
  const selectedStyle = ringStyles.find((style) => style.id === config.style) ?? ringStyles[0]!
  const ringPrice = estimateRingPrice(config, metalSpot)
  const opalIsPricedPerStone =
    selectedOpal?.selectionKind === 'individual' || selectedOpal?.selectionKind === 'assortment'
  const opalPrice = opalIsPricedPerStone && selectedOpal.price > 0 ? selectedOpal.price : undefined
  const estimateTotal = ringPrice === null ? null : formatWholeDollars(ringPrice + (opalPrice ?? 0))
  const estimateDetail =
    ringPrice === null
      ? 'Platinum is quoted at your consultation'
      : opalPrice
        ? `Ring ${formatWholeDollars(ringPrice)} + opal ${formatWholeDollars(opalPrice)}`
        : selectedOpal
          ? 'Ring only. Stone quoted at your consultation'
          : 'Ring only. Pick an opal to see the total'
  const estimate = estimateTotal ? `${estimateTotal}. ${estimateDetail}` : estimateDetail
  const isStartingDesign = useMemo(
    () =>
      JSON.stringify(config) === JSON.stringify(initialConfig) &&
      metalFinish === 'polished' &&
      bandWidth === 'classic' &&
      recessFinish === 'patina' &&
      engravingText.trim() === '',
    [bandWidth, config, engravingText, initialConfig, metalFinish, recessFinish]
  )
  const activeFinishPreset = metalFinishPresets[metalFinish]
  const activeBandWidthPreset = bandWidthPresets[bandWidth]
  const activeRecessPreset = recessFinishPresets[recessFinish]
  const sizeRow = getRingSizeInfo(config.size)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const url = designUrlForConfig(config)
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    }, 80)
    return () => window.clearTimeout(timeout)
  }, [config])

  function updateConfig<K extends keyof RingConfig>(key: K, value: RingConfig[K]) {
    setConfig((current) => ({ ...current, [key]: value }))
  }

  function selectOpal(opal: BuilderOpal) {
    setConfig((current) => configWithOpal(current, opal))
  }

  function clearOpal() {
    setConfig((current) =>
      applyRingStyle({ ...current, ...defaultOpalPlacement, opalId: undefined }, current.style)
    )
  }

  const engravingLine = engravingText.trim()
    ? `\nInside-band engraving (${engravingFont === 'serif' ? 'Atelier Serif' : 'Modern Sans'}): "${engravingText.trim()}"`
    : ''

  const contactParams = new URLSearchParams({
    subject: 'custom-design',
    product: `Custom ring concept: ${description}`,
    message: `I created a custom ring concept and would like to discuss stone availability, final design, timing, and an exact quote.\n\nConcept: ${description}\nBench finish: ${activeFinishPreset.label}\nBand width: ${activeBandWidthPreset.label} (${activeBandWidthPreset.mmLabel})\nRecess detail: ${activeRecessPreset.label}${engravingLine}\n\nBuilder estimate (AUD): ${estimate}`,
    design: JSON.stringify(config),
  })
  const contactHref = `/contact?${contactParams.toString()}`

  function handleSaveToShortlist() {
    let thumbnailDataUrl: string | undefined
    try {
      thumbnailDataUrl = canvasRef.current?.toDataURL('image/png')
    } catch {
      thumbnailDataUrl = undefined
    }
    const nextItem: SavedDesignConcept = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      config: { ...config },
      bandWidth,
      metalFinish,
      recessFinish,
      engravingText: engravingText.trim(),
      engravingFont,
      description,
      estimateTotal,
      estimateDetail,
      opalName: selectedOpal?.name,
      thumbnailDataUrl,
      contactHref,
    }
    setSavedDesigns((current) => [nextItem, ...current].slice(0, 4))
    setShareStatus('Saved to shortlist for comparison.')
  }

  function handleLoadSavedDesign(item: SavedDesignConcept) {
    setConfig(item.config)
    setBandWidth(item.bandWidth ?? 'classic')
    setMetalFinish(item.metalFinish)
    setRecessFinish(item.recessFinish ?? 'patina')
    setEngravingText(item.engravingText)
    setEngravingFont(item.engravingFont)
    setShareStatus('Loaded saved concept into 3D studio.')
  }

  async function shareDesign() {
    const url = designUrlForConfig(config)
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'My Good Opal Co ring concept',
          text: description,
          url: url.toString(),
        })
        setShareStatus('Design shared.')
      } else {
        await navigator.clipboard.writeText(url.toString())
        setShareStatus('Design link copied.')
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(url.toString())
        setShareStatus('Design link copied.')
      } catch {
        setShareStatus('Could not copy automatically. Copy the address from your browser.')
      }
    }
  }

  const viewerResetKey = JSON.stringify([
    selectedOpal?.id ?? 'reference-opal',
    config.style,
    config.metal,
    renderModel,
  ])

  const engravingStep = hasEditableOpalPhoto ? '05' : '04'
  const sizeStep = hasEditableOpalPhoto ? '06' : '05'

  return (
    <section aria-labelledby="builder-heading" className="bg-bg">
      <div className="grid lg:h-[calc(100svh-5rem)] lg:min-h-[36rem] lg:grid-cols-[minmax(0,1fr)_minmax(26rem,30rem)] xl:grid-cols-[minmax(0,1fr)_33rem]">
        <div className="sticky top-[52px] z-20 min-w-0 self-start shadow-[0_8px_24px_rgb(31_30_25/0.12)] sm:static sm:shadow-none lg:h-full">
          <ViewerErrorBoundary resetKey={viewerResetKey}>
            <RingPreview
              bandWidth={bandWidth}
              config={config}
              description={description}
              engravingFont={engravingFont}
              engravingText={engravingText}
              estimateLabel={estimateTotal ? `${estimateTotal} AUD` : estimateDetail}
              metalFinish={metalFinish}
              onCanvasReady={handleCanvasReady}
              onSelectMetal={(metal) => updateConfig('metal', metal)}
              onViewChange={setPreviewView}
              recessFinish={recessFinish}
              reference={{
                image: selectedStyle.referenceImage,
                name: selectedStyle.referenceName,
              }}
              renderModel={renderModel}
              selectedOpal={selectedOpal}
              view={previewView}
            />
          </ViewerErrorBoundary>
        </div>

        <div className="flex min-h-0 min-w-0 flex-col lg:border-l lg:border-rule">
          <div className="flex-1 px-5 pb-8 pt-5 sm:px-8 lg:overflow-y-auto lg:overscroll-contain lg:pt-6">
            <Link
              href="/services"
              className="-ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-sm px-1 text-xs text-ink-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" /> Custom jewellery
            </Link>
            <h1
              id="builder-heading"
              className="text-balance font-serif text-3xl font-medium leading-tight sm:text-4xl"
            >
              Design your opal ring
            </h1>
            <p className="mt-2 max-w-[48ch] text-sm leading-6 text-ink-2">
              Pick a metal, one of our designs and a real opal from the shop. We quote the finished
              ring before anything is made.
            </p>

            {unavailableOpalRequested && (
              <p
                role="status"
                className="mt-5 rounded-sm border border-rule bg-bg px-4 py-3 text-sm leading-6 text-ink"
              >
                The opal saved in this link is no longer available. We have not substituted a
                different stone. Choose another available opal below to continue.
              </p>
            )}

            <div className="mt-5 divide-y divide-rule [&>*:first-child]:pt-2 [&>*]:py-6">
              <div className="space-y-4">
                <OptionGroup
                  step="01"
                  label="Metal"
                  configKey="metal"
                  options={metals}
                  value={config.metal}
                  onChange={updateConfig}
                  note="Our reference rings are sterling silver; gold and platinum are made to order"
                />
                <div role="group" aria-label="Bench surface finish">
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
                    Bench finish
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {metalFinishList.map((preset) => {
                      const active = metalFinish === preset.id
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setMetalFinish(preset.id)}
                          className={cn(
                            'inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
                            active
                              ? 'border-ink bg-ink text-bg'
                              : 'border-rule bg-bg text-ink hover:border-rule-2'
                          )}
                        >
                          {preset.label}
                        </button>
                      )
                    })}
                  </div>
                  <p className="mt-1.5 text-xs text-ink-2">{activeFinishPreset.detail}</p>
                </div>
                <div className="space-y-4">
                  <div role="group" aria-label="Band width profile">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
                      Band width
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {bandWidthList.map((preset) => {
                        const active = bandWidth === preset.id
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setBandWidth(preset.id)}
                            className={cn(
                              'inline-flex min-h-9 items-center justify-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
                              active
                                ? 'border-ink bg-ink text-bg'
                                : 'border-rule bg-bg text-ink hover:border-rule-2'
                            )}
                          >
                            <span>{preset.label}</span>
                            <span
                              className={cn(
                                'text-[10px] tabular-nums',
                                active ? 'text-bg/70' : 'text-ink-3'
                              )}
                            >
                              {preset.mmLabel}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <div role="group" aria-label="Setting recess detail">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">
                      Recess contrast
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {recessFinishList.map((preset) => {
                        const active = recessFinish === preset.id
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setRecessFinish(preset.id)}
                            className={cn(
                              'inline-flex min-h-9 items-center justify-center rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
                              active
                                ? 'border-ink bg-ink text-bg'
                                : 'border-rule bg-bg text-ink hover:border-rule-2'
                            )}
                          >
                            {preset.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <RingStylePicker
                  selectedOpal={selectedOpal}
                  value={config.style}
                  onSelect={(style) =>
                    setConfig((current) => {
                      const styled = applyRingStyle(current, style.id)
                      return selectedOpal
                        ? { ...styled, shape: shapeForOpal(selectedOpal) }
                        : styled
                    })
                  }
                />
              </div>
              <div>
                <OpalPicker
                  opals={opals}
                  selectedId={config.opalId}
                  onSelect={selectOpal}
                  onClear={clearOpal}
                />
              </div>

              {selectedOpal && hasEditableOpalPhoto && (
                <div>
                  <OpalPlacementEditor
                    metal={config.metal}
                    opal={selectedOpal}
                    style={config.style}
                    placement={{
                      opalPositionX: config.opalPositionX,
                      opalPositionY: config.opalPositionY,
                      opalScale: config.opalScale,
                      opalRotation: config.opalRotation,
                    }}
                    onChange={(placement) => setConfig((current) => ({ ...current, ...placement }))}
                  />
                </div>
              )}

              {/* Live 3D Inner-Band Personal Engraving */}
              <fieldset>
                <StepLegend step={engravingStep}>
                  Inside engraving <span className="font-sans text-xs font-normal text-ink-3">(optional)</span>
                </StepLegend>
                <div className="mt-3 space-y-2.5">
                  <div className="relative">
                    <label htmlFor="ring-engraving-input" className="sr-only">
                      Inside-band custom engraving text
                    </label>
                    <PenLine
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                    />
                    <input
                      id="ring-engraving-input"
                      type="text"
                      maxLength={18}
                      value={engravingText}
                      onChange={(event) => setEngravingText(event.target.value)}
                      placeholder="Initials, date, or short phrase"
                      className="min-h-11 w-full rounded-full border border-rule bg-bg pl-9 pr-14 text-sm text-ink placeholder:text-ink-2 focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[11px] tabular-nums text-ink-3">
                      {engravingText.length}/18
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div role="group" aria-label="Engraving lettering style" className="flex gap-1.5">
                      <button
                        type="button"
                        aria-pressed={engravingFont === 'serif'}
                        onClick={() => setEngravingFont('serif')}
                        className={cn(
                          'inline-flex min-h-8 items-center rounded-full border px-3 font-serif text-xs italic transition-colors',
                          engravingFont === 'serif'
                            ? 'border-ink bg-ink text-bg'
                            : 'border-rule bg-bg text-ink hover:border-rule-2'
                        )}
                      >
                        Atelier Serif
                      </button>
                      <button
                        type="button"
                        aria-pressed={engravingFont === 'sans'}
                        onClick={() => setEngravingFont('sans')}
                        className={cn(
                          'inline-flex min-h-8 items-center rounded-full border px-3 text-[11px] font-medium uppercase tracking-[0.06em] transition-colors',
                          engravingFont === 'sans'
                            ? 'border-ink bg-ink text-bg'
                            : 'border-rule bg-bg text-ink hover:border-rule-2'
                        )}
                      >
                        Modern Sans
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewView('inside')}
                      className="inline-flex min-h-8 items-center gap-1.5 text-xs font-medium text-accent underline decoration-accent/50 underline-offset-4 hover:text-ink"
                    >
                      <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                      Preview inside band
                    </button>
                  </div>
                </div>
              </fieldset>

              <fieldset>
                <StepLegend step={sizeStep}>Ring size</StepLegend>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <select
                    value={config.size}
                    onChange={(event) => updateConfig('size', Number(event.target.value))}
                    className="h-11 w-32 shrink-0 rounded-full border border-rule bg-bg px-4 py-0 text-sm leading-normal text-ink focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
                    aria-label="US ring size concept"
                  >
                    {[
                      4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5,
                      13,
                    ].map((size) => (
                      <option key={size} value={size}>
                        US {size}
                      </option>
                    ))}
                  </select>
                  <span className="inline-flex min-h-9 items-center rounded-full border border-rule bg-plinth/60 px-3 text-xs font-medium text-ink">
                    AU / UK {sizeRow.au} · {sizeRow.diameterMm} mm
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide(true)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rule bg-bg px-3 text-xs font-medium text-ink transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Ruler aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
                    Find your size
                  </button>
                </div>
                <p className="mt-2 text-xs leading-5 text-ink-2">
                  Know an AU or UK letter size instead? Add it to your enquiry. We confirm sizing
                  before making.
                </p>
              </fieldset>
            </div>

            <button
              type="button"
              onClick={() => {
                setConfig(initialConfig)
                setMetalFinish('polished')
                setBandWidth('classic')
                setRecessFinish('patina')
                setEngravingText('')
                setEngravingFont('serif')
              }}
              disabled={isStartingDesign}
              className="inline-flex min-h-10 items-center gap-2 text-xs text-ink-2 underline decoration-ink-3 underline-offset-4 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" /> Restore starting design
            </button>
          </div>

          <div
            data-bottom-bar
            className="sticky bottom-0 z-20 border-t border-rule bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85 lg:static"
          >
            <div className="px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-8 lg:py-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p
                    aria-live="polite"
                    className="line-clamp-1 font-serif text-base leading-snug sm:text-lg lg:line-clamp-2"
                  >
                    <span className="sr-only">Your concept: </span>
                    {description}
                  </p>
                  <p className="mt-1 text-base font-medium text-ink sm:text-lg">
                    {estimateTotal ? (
                      <>
                        Subtotal {estimateTotal}{' '}
                        <span className="text-xs font-normal text-ink-2">
                          AUD{opalPrice ? '' : ', ring only'}
                        </span>
                      </>
                    ) : (
                      estimateDetail
                    )}
                  </p>
                </div>

                {savedDesigns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCompareModal(true)}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-accent/40 bg-plinth px-3 text-xs font-medium text-ink transition-colors hover:border-ink"
                  >
                    <Layers aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
                    Compare ({savedDesigns.length})
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex gap-2">
                <Link
                  href={contactHref}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-bg transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-base"
                >
                  Request my design consultation{' '}
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleSaveToShortlist}
                  aria-label="Save design to shortlist for comparison"
                  title="Save concept to compare side by side"
                  className="inline-flex min-h-12 w-12 shrink-0 items-center justify-center rounded-full border border-rule bg-bg text-ink transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  <BookmarkPlus aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={shareDesign}
                  aria-label="Share this design"
                  className="inline-flex min-h-12 w-12 shrink-0 items-center justify-center rounded-full border border-rule bg-bg text-ink transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  <Share2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
              <p className="min-h-0 text-xs text-ink-2 empty:hidden" aria-live="polite">
                {shareStatus}
              </p>
            </div>
          </div>
        </div>
      </div>

      {showSizeGuide && (
        <RingSizeGuideModal
          currentSize={config.size}
          onApply={(size) => updateConfig('size', size)}
          onClose={() => setShowSizeGuide(false)}
        />
      )}

      {showCompareModal && (
        <DesignCompareModal
          items={savedDesigns}
          onClose={() => setShowCompareModal(false)}
          onLoad={handleLoadSavedDesign}
          onRemove={(id) =>
            setSavedDesigns((current) => current.filter((item) => item.id !== id))
          }
        />
      )}
    </section>
  )
}
