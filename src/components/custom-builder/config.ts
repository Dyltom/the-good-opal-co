import { z } from 'zod'
import type { BuilderStoneContourV1 } from '@/lib/custom-builder/stone-contour'
import { soldReferenceContourCalibrations } from '@/lib/custom-builder/sold-reference-contours'

export const metalIds = [
  'sterling-silver',
  '9ct-gold',
  '14k-gold',
  '18k-gold',
  'white-gold',
  'rose-gold',
  'platinum',
] as const
export const stoneIds = ['blue-green', 'sunset', 'lightning', 'crystal'] as const
export const shapeIds = ['oval', 'round', 'elongated', 'cushion', 'pear', 'heart'] as const
export const settingIds = ['bezel', 'beaded', 'claw-4', 'claw-6', 'claw-8'] as const
export const bandIds = ['thin', 'chunky'] as const
export const styleIds = [
  'gemini',
  'coral',
  'sun-moon',
  'aurora',
  'crown',
  'dewdrop',
  'horizon',
  'shell',
] as const

/**
 * Identity of the procedural geometry currently rendered by RingScene. Maker
 * approval applies only when Payload names this exact version for the style.
 */
export const proceduralRingModelVersions: Readonly<Record<(typeof styleIds)[number], string>> = {
  gemini: 'procedural-v4',
  coral: 'procedural-v5',
  'sun-moon': 'procedural-v3',
  aurora: 'procedural-v4',
  crown: 'procedural-v1',
  dewdrop: 'procedural-v1',
  horizon: 'procedural-v1',
  shell: 'procedural-v2',
}

export const ringConfigSchema = z.object({
  metal: z.enum(metalIds),
  stone: z.enum(stoneIds),
  style: z.enum(styleIds),
  shape: z.enum(shapeIds),
  setting: z.enum(settingIds),
  band: z.enum(bandIds),
  size: z.number().min(4).max(13),
  opalId: z.string().trim().max(30).optional(),
  opalPositionX: z.number().min(-0.45).max(0.45),
  opalPositionY: z.number().min(-0.45).max(0.45),
  opalScale: z.number().min(1).max(2.25),
  opalRotation: z.number().min(-180).max(180),
})

export type RingConfig = z.infer<typeof ringConfigSchema>

export type OpalPlacement = Pick<
  RingConfig,
  'opalPositionX' | 'opalPositionY' | 'opalScale' | 'opalRotation'
>

export const defaultOpalPlacement: OpalPlacement = {
  opalPositionX: 0,
  opalPositionY: 0,
  opalScale: 1,
  opalRotation: 0,
}

export function opalPlacementFromConfig(config: RingConfig): OpalPlacement {
  return {
    opalPositionX: config.opalPositionX,
    opalPositionY: config.opalPositionY,
    opalScale: config.opalScale,
    opalRotation: config.opalRotation,
  }
}

export interface BuilderOpal {
  id: string
  name: string
  slug: string
  imageUrl: string
  imageAlt: string
  price: number
  stoneType: string
  stoneTypeLabel: string
  originLabel?: string
  weight?: number
  selectionKind: 'individual' | 'assortment' | 'parcel' | 'specimen'
  renderStone: RingConfig['stone']
  visual: {
    silhouette: RingConfig['shape']
    aspectRatio: number
    bodyColour: string
    flashColours: readonly [string, ...string[]]
    transmission: number
    patternSeed: number
    evidence: 'catalogue' | 'type-fallback'
    photoFit?: 'reviewed' | 'estimated'
    /** Content-addressed, contour-masked face generated from the reviewed source photo. */
    canonicalFace?: {
      inputHash: string
      sourceImageHash: string
      url: string
    }
    contour?: BuilderStoneContourV1
    contourEvidence?: 'maker-drawing' | 'photo-traced' | 'supported-silhouette'
    recommendedStyle: RingConfig['style']
    textureCrop?: {
      focalX: number
      focalY: number
      zoom: number
      rotation?: number
    }
    dimensionsMm?: {
      width: number
      length: number
      depth: number
    }
    dimensionEvidence?: 'catalogue' | 'maker-measured'
  }
}

export interface ConfigOption<T extends string> {
  id: T
  label: string
  detail: string
  colour?: string
}

export interface RingStyleOption extends ConfigOption<RingConfig['style']> {
  shape: RingConfig['shape']
  setting: RingConfig['setting']
  band: RingConfig['band']
  referenceName: string
  referenceImage: string
  referenceOpal: Pick<BuilderOpal, 'renderStone' | 'visual'>
}

export interface RingStyleFit {
  kind: 'original' | 'adapted' | 'concept' | 'incompatible'
  label: string
}

export interface RingStyleGeometryProfile {
  bezelLipProfile: readonly BezelLipProfileKnot[]
  bezelWallOffset: number
  bezelWallThickness: number
  bezelLipOffset: number
  bezelLipRadius: number
  /** Oxidized seat visible outside the stone edge, in scene units (10 mm each). */
  patinaSeatReveal: number
  /** Bright filed rail outside an oxidized clean bezel, in scene units. */
  brightOuterRailThickness: number
  haloOffset: number
  beadRadius: number
  beadCount: number
  beadPitchMm: number
  beadFlattening: number
  beadAsymmetry: number
  beadRoughness: number
  /** Required neighbouring solder overlap in scene units (10 mm each). */
  beadMinimumOverlap: number
  /** Low solder meniscus joining neighbouring grains, in scene units. */
  beadBridgeRadius: number
  /** Height of the solder meniscus centre above the setting datum. */
  beadBridgeZ: number
  /** Maximum filing/stretch along the halo tangent; preserves radial head size. */
  beadTangentialStretchMax: number
  beadShape: 'granulated' | 'none'
  beadPrimitive: 'faceted-organic-granule' | 'none' | 'organic-granule' | 'rounded-granule'
  beadVariation: number
  haloPhase: number
  haloSupportCoverage: number
  haloValleySupportCoverage: number
  innerSeamOffset: number
  innerSeamRadius: number
  innerSeamVariation: number
  cupDepth: number
  cupTaper: number
  domeHeightRatio: number
  visibleSeatCap: number
  shoulderUnderlap: number
  shoulderJoinDrop: number
  shoulderTransition: number
  shoulderBlendLengthMm: number
  shoulderLandingLengthMm: number
  crossSectionPower: number
  shankInnerFacePower: number
  metalRoughness: number
  shankRadius: number
  shankDepth: number
  shoulderRadius: number
  shoulderDepth: number
  shankForgedVariation: number
  surfaceNormalVariation: number
  surfaceSeed: number
}

export interface BezelLipProfileKnot {
  finish: 'metal' | 'patina'
  heightOffset: number
  radialProgress: number
  /** Exact offset from the stone contour; bypasses handmade outer-rail variation. */
  stoneReveal?: number
}

type BezelSeatGeometry = Pick<
  RingStyleGeometryProfile,
  | 'bezelLipOffset'
  | 'bezelLipRadius'
  | 'bezelWallOffset'
  | 'bezelWallThickness'
  | 'patinaSeatReveal'
>

/** Places the patina-to-metal transition by its visible width outside the stone. */
export function getPatinaSeatProgress(profile: BezelSeatGeometry): number {
  const innerOffset = profile.bezelLipOffset - profile.bezelLipRadius
  const outerOffset = profile.bezelWallOffset + profile.bezelWallThickness / 2
  const crownWidth = outerOffset - innerOffset
  if (crownWidth <= 0) return 0

  return Math.min(1, Math.max(0, (profile.patinaSeatReveal - innerOffset) / crownWidth))
}

export function getHaloSupportGeometry(
  profile: Pick<
    RingStyleGeometryProfile,
    'beadRadius' | 'bezelWallOffset' | 'bezelWallThickness' | 'haloOffset' | 'haloSupportCoverage'
  >
): { offset: number; thickness: number } {
  const bezelOuterOffset = profile.bezelWallOffset + profile.bezelWallThickness / 2
  const haloOuterOffset = profile.haloOffset + profile.beadRadius * profile.haloSupportCoverage
  const thickness = Math.max(0, haloOuterOffset - bezelOuterOffset)

  return {
    offset: bezelOuterOffset + thickness / 2,
    thickness,
  }
}

const geminiBezelSeat = {
  bezelLipOffset: 0.002,
  bezelLipRadius: 0.012,
  // The sold ring has a broad oxidized seat ending in a thin handmade outer
  // rail. Overall head width comes from that dark seat, not a swollen bright lip.
  bezelWallOffset: 0.022,
  bezelWallThickness: 0.042,
  // Owned face-on photographs show a readable bright handmade rail outside
  // the oxidized seat. The earlier 0.38 mm reveal left only a hairline rail.
  patinaSeatReveal: 0.03,
} satisfies BezelSeatGeometry

const coralBezelSeat = {
  bezelLipOffset: 0.002,
  bezelLipRadius: 0.012,
  bezelWallOffset: 0.028,
  bezelWallThickness: 0.054,
  patinaSeatReveal: 0.04,
} satisfies BezelSeatGeometry

const sunMoonBezelSeat = {
  bezelLipOffset: 0.002,
  bezelLipRadius: 0.012,
  bezelWallOffset: 0.022,
  bezelWallThickness: 0.04,
  patinaSeatReveal: 0.012,
} satisfies BezelSeatGeometry

const auroraBezelSeat = {
  bezelLipOffset: 0.002,
  bezelLipRadius: 0.012,
  bezelWallOffset: 0.022,
  bezelWallThickness: 0.042,
  patinaSeatReveal: 0.014,
} satisfies BezelSeatGeometry

const plainSettingGeometry = {
  bezelLipProfile: [
    { radialProgress: 0, heightOffset: 0, finish: 'patina' },
    {
      radialProgress: getPatinaSeatProgress(geminiBezelSeat),
      heightOffset: 0.003,
      finish: 'patina',
      stoneReveal: geminiBezelSeat.patinaSeatReveal,
    },
    { radialProgress: 0.96, heightOffset: 0.002, finish: 'metal' },
    { radialProgress: 1, heightOffset: -0.005, finish: 'metal' },
  ],
  ...geminiBezelSeat,
  brightOuterRailThickness: 0,
  haloOffset: 0,
  beadRadius: 0,
  beadCount: 0,
  beadPitchMm: 0,
  beadFlattening: 0.7,
  beadAsymmetry: 0,
  beadRoughness: 0.34,
  beadMinimumOverlap: 0,
  beadBridgeRadius: 0,
  beadBridgeZ: 0,
  beadTangentialStretchMax: 1,
  beadShape: 'none',
  beadPrimitive: 'none',
  beadVariation: 0,
  haloPhase: 0,
  haloSupportCoverage: 0,
  haloValleySupportCoverage: 0,
  innerSeamOffset: 0.003,
  innerSeamRadius: 0.018,
  innerSeamVariation: 0.001,
  cupDepth: 0.048,
  cupTaper: 0.022,
  domeHeightRatio: 0.13,
  visibleSeatCap: 0.036,
  shoulderUnderlap: 0.18,
  shoulderJoinDrop: 0.028,
  shoulderTransition: 0.04,
  shoulderBlendLengthMm: 1.4,
  shoulderLandingLengthMm: 1.2,
  crossSectionPower: 0.76,
  shankInnerFacePower: 0.4,
  metalRoughness: 0.28,
  shankRadius: 0.088,
  shankDepth: 0.055,
  shoulderRadius: 0.074,
  shoulderDepth: 0.057,
  shankForgedVariation: 0.006,
  surfaceNormalVariation: 0.05,
  surfaceSeed: 83,
} satisfies RingStyleGeometryProfile

const chunkyBandGeometry = {
  shankRadius: 0.24,
  shankDepth: 0.075,
  shoulderRadius: 0.22,
  shoulderDepth: 0.078,
  crossSectionPower: 0.5,
} satisfies Partial<RingStyleGeometryProfile>

export const ringStyleGeometryProfiles: Record<RingConfig['style'], RingStyleGeometryProfile> = {
  gemini: {
    bezelLipProfile: [
      { radialProgress: 0, heightOffset: 0, finish: 'patina' },
      {
        radialProgress: getPatinaSeatProgress(geminiBezelSeat),
        heightOffset: 0.003,
        finish: 'patina',
        stoneReveal: geminiBezelSeat.patinaSeatReveal,
      },
      { radialProgress: 0.96, heightOffset: 0.002, finish: 'metal' },
      { radialProgress: 0.985, heightOffset: -0.001, finish: 'metal' },
      { radialProgress: 1, heightOffset: -0.005, finish: 'metal' },
    ],
    ...geminiBezelSeat,
    brightOuterRailThickness: 0.024,
    haloOffset: 0,
    beadRadius: 0,
    beadCount: 0,
    beadPitchMm: 0,
    beadFlattening: 0.7,
    beadAsymmetry: 0,
    beadRoughness: 0.34,
    beadMinimumOverlap: 0.002,
    beadBridgeRadius: 0,
    beadBridgeZ: 0,
    beadTangentialStretchMax: 1,
    beadShape: 'none',
    beadPrimitive: 'none',
    beadVariation: 0,
    haloPhase: 0,
    haloSupportCoverage: 0,
    haloValleySupportCoverage: 0,
    innerSeamOffset: 0.003,
    innerSeamRadius: 0.018,
    innerSeamVariation: 0.001,
    cupDepth: 0.048,
    cupTaper: 0.022,
    // Unmeasured catalogue stones previously stood visibly proud of the sold
    // Gemini references. Keep the provisional crown close to 1 mm until a
    // measured side profile exists; measured stones remain dimension-driven.
    domeHeightRatio: 0.13,
    visibleSeatCap: 0.036,
    shoulderUnderlap: 0.18,
    // Bury the shoulder face into the cup by roughly 0.3 mm. A shallower
    // overlap passed numeric contact checks but still showed an air line.
    shoulderJoinDrop: 0.028,
    shoulderTransition: 0.04,
    shoulderBlendLengthMm: 1.4,
    shoulderLandingLengthMm: 1.2,
    crossSectionPower: 0.76,
    shankInnerFacePower: 0.4,
    metalRoughness: 0.31,
    shankRadius: 0.088,
    shankDepth: 0.055,
    // Sold face-on references taper into the bezel instead of flaring at it.
    shoulderRadius: 0.074,
    shoulderDepth: 0.057,
    shankForgedVariation: 0.012,
    surfaceNormalVariation: 0.075,
    surfaceSeed: 19,
  },
  coral: {
    bezelLipProfile: [
      { radialProgress: 0, heightOffset: 0, finish: 'patina' },
      { radialProgress: 0.3, heightOffset: -0.003, finish: 'patina' },
      {
        radialProgress: getPatinaSeatProgress(coralBezelSeat),
        heightOffset: -0.003,
        finish: 'patina',
        stoneReveal: coralBezelSeat.patinaSeatReveal,
      },
      { radialProgress: 0.96, heightOffset: 0.001, finish: 'metal' },
      { radialProgress: 1, heightOffset: -0.003, finish: 'metal' },
    ],
    ...coralBezelSeat,
    brightOuterRailThickness: 0.028,
    haloOffset: 0,
    beadRadius: 0,
    beadCount: 0,
    beadPitchMm: 0,
    beadFlattening: 0.7,
    beadAsymmetry: 0,
    beadRoughness: 0.34,
    beadMinimumOverlap: 0,
    beadBridgeRadius: 0,
    beadBridgeZ: 0,
    beadTangentialStretchMax: 1,
    beadShape: 'none',
    beadPrimitive: 'none',
    beadVariation: 0,
    haloPhase: 0,
    haloSupportCoverage: 0,
    haloValleySupportCoverage: 0,
    innerSeamOffset: 0.001,
    innerSeamRadius: 0.024,
    innerSeamVariation: 0.0025,
    cupDepth: 0.035,
    cupTaper: 0.02,
    // Coral references read as low cabochons inside a broad recessed seat.
    domeHeightRatio: 0.095,
    visibleSeatCap: 0.06,
    shoulderUnderlap: 0.17,
    shoulderJoinDrop: 0.024,
    shoulderTransition: 0.038,
    shoulderBlendLengthMm: 1.3,
    shoulderLandingLengthMm: 1.1,
    crossSectionPower: 0.78,
    shankInnerFacePower: 0.42,
    metalRoughness: 0.31,
    shankRadius: 0.082,
    shankDepth: 0.047,
    shoulderRadius: 0.06,
    shoulderDepth: 0.049,
    shankForgedVariation: 0.016,
    surfaceNormalVariation: 0.09,
    surfaceSeed: 37,
  },
  'sun-moon': {
    bezelLipProfile: [
      { radialProgress: 0, heightOffset: 0, finish: 'patina' },
      {
        radialProgress: getPatinaSeatProgress(sunMoonBezelSeat),
        heightOffset: 0.002,
        finish: 'patina',
        stoneReveal: sunMoonBezelSeat.patinaSeatReveal,
      },
      { radialProgress: 0.52, heightOffset: 0.001, finish: 'metal' },
      { radialProgress: 1, heightOffset: -0.005, finish: 'metal' },
    ],
    ...sunMoonBezelSeat,
    brightOuterRailThickness: 0,
    // Forty counted reference grains span the face-on head around the 8 × 10 mm
    // draft stone. Keep the small solder grains tight to the bezel so the
    // oxidized web reads as a seam, not a dark moat or detached pearl chain.
    haloOffset: 0.1,
    beadRadius: 0.038,
    beadCount: 40,
    beadPitchMm: 1,
    beadFlattening: 0.58,
    beadAsymmetry: 0.08,
    beadRoughness: 0.62,
    beadMinimumOverlap: 0,
    beadBridgeRadius: 0.022,
    beadBridgeZ: 0.03,
    beadTangentialStretchMax: 1.08,
    beadShape: 'granulated',
    beadPrimitive: 'rounded-granule',
    beadVariation: 1.8,
    haloPhase: -Math.PI / 2,
    haloSupportCoverage: 0.62,
    haloValleySupportCoverage: 0.9,
    innerSeamOffset: 0.003,
    innerSeamRadius: 0.018,
    innerSeamVariation: 0.001,
    cupDepth: 0.06,
    cupTaper: 0.026,
    domeHeightRatio: 0.125,
    visibleSeatCap: 0.044,
    shoulderUnderlap: 0.18,
    shoulderJoinDrop: 0.026,
    shoulderTransition: 0.042,
    shoulderBlendLengthMm: 1.5,
    shoulderLandingLengthMm: 1.3,
    crossSectionPower: 0.74,
    shankInnerFacePower: 0.38,
    metalRoughness: 0.38,
    shankRadius: 0.086,
    shankDepth: 0.05,
    shoulderRadius: 0.069,
    shoulderDepth: 0.052,
    shankForgedVariation: 0.013,
    surfaceNormalVariation: 0.095,
    surfaceSeed: 53,
  },
  aurora: {
    bezelLipProfile: [
      { radialProgress: 0, heightOffset: 0, finish: 'patina' },
      {
        radialProgress: getPatinaSeatProgress(auroraBezelSeat),
        heightOffset: 0.002,
        finish: 'patina',
        stoneReveal: auroraBezelSeat.patinaSeatReveal,
      },
      { radialProgress: 0.58, heightOffset: 0, finish: 'metal' },
      { radialProgress: 1, heightOffset: -0.006, finish: 'metal' },
    ],
    ...auroraBezelSeat,
    brightOuterRailThickness: 0,
    // Sold Aurora references show broad, low, softly rounded fused granules.
    // Keep them connected to the dark support web without turning them into
    // either faceted gemstones or a mathematically perfect pearl halo.
    haloOffset: 0.096,
    beadRadius: 0.045,
    beadCount: 28,
    beadPitchMm: 1.12,
    beadFlattening: 0.5,
    beadAsymmetry: 0.12,
    beadRoughness: 0.68,
    beadMinimumOverlap: 0.003,
    beadBridgeRadius: 0.032,
    beadBridgeZ: 0.03,
    beadTangentialStretchMax: 1.1,
    beadShape: 'granulated',
    beadPrimitive: 'faceted-organic-granule',
    beadVariation: 1.8,
    haloPhase: -Math.PI / 2,
    haloSupportCoverage: 0.62,
    haloValleySupportCoverage: 0.9,
    innerSeamOffset: 0.003,
    innerSeamRadius: 0.02,
    innerSeamVariation: 0.001,
    cupDepth: 0.065,
    cupTaper: 0.03,
    domeHeightRatio: 0.1125,
    visibleSeatCap: 0.028,
    shoulderUnderlap: 0.19,
    shoulderJoinDrop: 0.027,
    shoulderTransition: 0.045,
    shoulderBlendLengthMm: 1.5,
    shoulderLandingLengthMm: 1.3,
    crossSectionPower: 0.72,
    shankInnerFacePower: 0.36,
    metalRoughness: 0.38,
    shankRadius: 0.089,
    shankDepth: 0.052,
    shoulderRadius: 0.072,
    shoulderDepth: 0.054,
    shankForgedVariation: 0.017,
    surfaceNormalVariation: 0.1,
    surfaceSeed: 71,
  },
  crown: { ...plainSettingGeometry, ...chunkyBandGeometry, domeHeightRatio: 0.17, surfaceSeed: 89 },
  dewdrop: {
    ...plainSettingGeometry,
    shankRadius: 0.078,
    shoulderRadius: 0.064,
    domeHeightRatio: 0.16,
    surfaceSeed: 97,
  },
  horizon: { ...plainSettingGeometry, ...chunkyBandGeometry, surfaceSeed: 101 },
  shell: { ...plainSettingGeometry, ...coralBezelSeat, domeHeightRatio: 0.1, surfaceSeed: 107 },
}

export const metals: readonly ConfigOption<RingConfig['metal']>[] = [
  {
    id: 'sterling-silver',
    label: 'Sterling silver',
    detail: 'Bright, cool finish',
    colour: '#d6d8db',
  },
  { id: '9ct-gold', label: '9ct gold', detail: 'Warm yellow gold', colour: '#d6cbb0' },
  { id: '14k-gold', label: '14K gold', detail: 'Richer yellow gold', colour: '#d8c593' },
  { id: '18k-gold', label: '18K gold', detail: 'Deepest yellow gold', colour: '#dcc07a' },
  { id: 'white-gold', label: '9ct white gold', detail: 'Cool polished finish', colour: '#dddad2' },
  { id: 'rose-gold', label: '9ct rose gold', detail: 'Soft blush tone', colour: '#d4b1a4' },
  { id: 'platinum', label: 'Platinum', detail: 'Dense pale lustre', colour: '#cfd3d8' },
]

export const stones: readonly ConfigOption<RingConfig['stone']>[] = [
  { id: 'blue-green', label: 'Blue-green', detail: 'Ocean colour play', colour: '#34b9b2' },
  { id: 'sunset', label: 'Sunset fire', detail: 'Coral and gold flashes', colour: '#ee8068' },
  { id: 'lightning', label: 'Lightning Ridge', detail: 'Deep body tone', colour: '#173350' },
  { id: 'crystal', label: 'Crystal opal', detail: 'Luminous and pale', colour: '#bce7df' },
]

export const shapes: readonly ConfigOption<RingConfig['shape']>[] = [
  { id: 'oval', label: 'Oval', detail: 'Classic balance' },
  { id: 'round', label: 'Round', detail: 'Bright symmetry' },
  { id: 'elongated', label: 'Long oval', detail: 'Elegant length' },
  { id: 'cushion', label: 'Cushion', detail: 'Softened square profile' },
  { id: 'pear', label: 'Pear', detail: 'Tapered teardrop profile' },
  { id: 'heart', label: 'Heart', detail: 'Carved double-lobed profile' },
]

export const settings: readonly ConfigOption<RingConfig['setting']>[] = [
  { id: 'bezel', label: 'Full bezel', detail: 'Continuous protective rim' },
  { id: 'beaded', label: 'Bezel with grain halo', detail: 'Full bezel and handmade silver grains' },
  { id: 'claw-4', label: 'Crown 4-claw', detail: 'Four claws hold the stone open to the light' },
  { id: 'claw-6', label: 'Crown 6-claw', detail: 'Six claws in a raised crown' },
  { id: 'claw-8', label: 'Crown 8-claw', detail: 'Four pairs of claws in a raised crown' },
]

export const bands: readonly ConfigOption<RingConfig['band']>[] = [
  { id: 'thin', label: 'Thin band', detail: 'Slim single shank used across the collection' },
  { id: 'chunky', label: 'Chunky band', detail: 'Wide, heavy band with the stone set into it' },
]

export const ringStyles: readonly RingStyleOption[] = [
  {
    id: 'gemini',
    label: 'Gemini',
    detail: 'Clean narrow bezel with a slim forged shank',
    shape: 'oval',
    setting: 'bezel',
    band: 'thin',
    referenceName: 'White Opal Gemini Ring',
    referenceImage: '/images/products/20210819_101941.jpg',
    referenceOpal: {
      renderStone: 'sunset',
      visual: {
        silhouette: 'oval',
        aspectRatio: 1.25,
        bodyColour: '#cbb8ae',
        flashColours: ['#ff5b4d', '#ffe04f', '#4cff8d', '#52a5ff'],
        transmission: 0.2,
        patternSeed: 19,
        evidence: 'catalogue',
        photoFit: 'reviewed',
        contour: soldReferenceContourCalibrations.gemini.contour,
        contourEvidence: 'supported-silhouette',
        recommendedStyle: 'gemini',
        textureCrop: { focalX: 0.528, focalY: 0.524, zoom: 8.2 },
        dimensionsMm: { width: 8, length: 10, depth: 3 },
      },
    },
  },
  {
    id: 'coral',
    label: 'Coral',
    detail: 'Square handmade bezel with a low dainty shank',
    shape: 'cushion',
    setting: 'bezel',
    band: 'thin',
    referenceName: 'Crystal Black Opal Coral Ring',
    referenceImage: '/images/products/20210819_101746.jpg',
    referenceOpal: {
      renderStone: 'lightning',
      visual: {
        silhouette: 'cushion',
        aspectRatio: 1,
        bodyColour: '#0c3152',
        flashColours: ['#2b65ff', '#35e873', '#0ed8e7'],
        transmission: 0.06,
        patternSeed: 29,
        evidence: 'catalogue',
        photoFit: 'reviewed',
        contour: soldReferenceContourCalibrations.coral.contour,
        contourEvidence: 'photo-traced',
        recommendedStyle: 'coral',
        textureCrop: { focalX: 0.503, focalY: 0.487, zoom: 6.26 },
        dimensionsMm: { width: 10, length: 10, depth: 3 },
      },
    },
  },
  {
    id: 'sun-moon',
    label: 'Sun & Moon',
    detail: 'Tight halo of small handmade silver grains',
    shape: 'oval',
    setting: 'beaded',
    band: 'thin',
    referenceName: 'Crystal Opal Sun and Moon Ring',
    referenceImage: '/images/products/20210819_102749.jpg',
    referenceOpal: {
      renderStone: 'crystal',
      visual: {
        silhouette: 'oval',
        aspectRatio: 1.25,
        bodyColour: '#c9cec5',
        flashColours: ['#72ff55', '#ffd93d', '#57b9ff', '#ff746d'],
        transmission: 0.26,
        patternSeed: 41,
        evidence: 'catalogue',
        photoFit: 'reviewed',
        contour: soldReferenceContourCalibrations['sun-moon'].contour,
        contourEvidence: 'supported-silhouette',
        recommendedStyle: 'sun-moon',
        textureCrop: { focalX: 0.5, focalY: 0.49, zoom: 7.5 },
        dimensionsMm: { width: 8, length: 10, depth: 3 },
      },
    },
  },
  {
    id: 'aurora',
    label: 'Aurora',
    detail: 'Irregular fused silver granules around a low pear bezel',
    shape: 'pear',
    setting: 'beaded',
    band: 'thin',
    referenceName: 'Aurora Opal Ring',
    referenceImage: '/images/products/20210819_102625-1.jpg',
    referenceOpal: {
      renderStone: 'blue-green',
      visual: {
        silhouette: 'pear',
        aspectRatio: 1.25,
        bodyColour: '#56c8d3',
        flashColours: ['#35dcf0', '#ff7b78', '#637dff', '#5fe29c'],
        transmission: 0.16,
        patternSeed: 53,
        evidence: 'catalogue',
        photoFit: 'reviewed',
        contour: soldReferenceContourCalibrations.aurora.contour,
        contourEvidence: 'supported-silhouette',
        recommendedStyle: 'aurora',
        textureCrop: { focalX: 0.5, focalY: 0.486, zoom: 8.45 },
        dimensionsMm: { width: 8, length: 10, depth: 3 },
      },
    },
  },
  {
    id: 'crown',
    label: 'Crown',
    detail: 'Large oval held high in a gold claw crown on a wide band',
    shape: 'oval',
    setting: 'claw-8',
    band: 'chunky',
    referenceName: 'Crystal Opal Crown Ring',
    referenceImage: '/images/products/crown-8-claw-opal-ring.jpg',
    referenceOpal: {
      renderStone: 'crystal',
      visual: {
        silhouette: 'oval',
        aspectRatio: 1.33,
        bodyColour: '#d5dcd2',
        flashColours: ['#3cf26a', '#5c7dff', '#ffb2d0'],
        transmission: 0.24,
        patternSeed: 61,
        evidence: 'catalogue',
        photoFit: 'reviewed',
        recommendedStyle: 'crown',
        textureCrop: { focalX: 0.468, focalY: 0.493, zoom: 2.9, rotation: 18 },
        dimensionsMm: { width: 12, length: 16, depth: 4 },
      },
    },
  },
  {
    id: 'dewdrop',
    label: 'Dewdrop',
    detail: 'Small oval in four claws on a slim everyday band',
    shape: 'oval',
    setting: 'claw-4',
    band: 'thin',
    referenceName: 'Crystal Opal Dewdrop Ring',
    referenceImage: '/images/products/dewdrop-4-claw-opal-ring.jpg',
    referenceOpal: {
      renderStone: 'crystal',
      visual: {
        silhouette: 'oval',
        aspectRatio: 1.4,
        bodyColour: '#c8cdd6',
        flashColours: ['#4fa8ff', '#ff6a5c', '#5cff9a'],
        transmission: 0.3,
        patternSeed: 67,
        evidence: 'catalogue',
        photoFit: 'reviewed',
        recommendedStyle: 'dewdrop',
        textureCrop: { focalX: 0.506, focalY: 0.519, zoom: 11.8 },
        dimensionsMm: { width: 5, length: 7, depth: 2.5 },
      },
    },
  },
  {
    id: 'horizon',
    label: 'Horizon',
    detail: 'Oval bezel set flush into a wide, heavy band',
    shape: 'oval',
    setting: 'bezel',
    band: 'chunky',
    referenceName: 'Crystal Opal Horizon Ring',
    referenceImage: '/images/products/horizon-chunky-band-opal-ring.jpg',
    referenceOpal: {
      renderStone: 'crystal',
      visual: {
        silhouette: 'oval',
        aspectRatio: 1.22,
        bodyColour: '#d9dde0',
        flashColours: ['#7c8cff', '#45f08a', '#ffb070'],
        transmission: 0.22,
        patternSeed: 71,
        evidence: 'catalogue',
        photoFit: 'reviewed',
        recommendedStyle: 'horizon',
        textureCrop: { focalX: 0.522, focalY: 0.504, zoom: 6.06, rotation: 90 },
        dimensionsMm: { width: 7, length: 8.5, depth: 3 },
      },
    },
  },
  {
    id: 'shell',
    label: 'Shell',
    detail: 'Carved freeform opal hugged by a fine bezel',
    shape: 'pear',
    setting: 'bezel',
    band: 'thin',
    referenceName: 'Crystal Opal Shell Ring',
    referenceImage: '/images/products/shell-freeform-bezel-opal-ring.jpg',
    referenceOpal: {
      renderStone: 'crystal',
      visual: {
        silhouette: 'pear',
        aspectRatio: 1.116,
        bodyColour: '#e1e5e2',
        flashColours: ['#45f070', '#3ad6ff', '#c9ff4a'],
        transmission: 0.2,
        patternSeed: 73,
        evidence: 'catalogue',
        photoFit: 'reviewed',
        contour: soldReferenceContourCalibrations.shell.contour,
        contourEvidence: 'photo-traced',
        recommendedStyle: 'shell',
        textureCrop: { focalX: 0.505, focalY: 0.46, zoom: 3.58 },
        dimensionsMm: { width: 9, length: 10, depth: 3 },
      },
    },
  },
]

export function getRingStyleReferenceOpal(styleId: RingConfig['style']): BuilderOpal {
  const style = ringStyles.find((option) => option.id === styleId) ?? ringStyles[0]!
  return {
    id: `reference-${style.id}`,
    name: style.referenceName,
    slug: `reference-${style.id}`,
    imageUrl: style.referenceImage,
    imageAlt: `${style.referenceName} sold-ring opal`,
    price: 0,
    stoneType: 'opal',
    stoneTypeLabel: 'Sold-ring reference opal',
    selectionKind: 'individual',
    ...style.referenceOpal,
  }
}

export const defaultRingConfig: RingConfig = {
  metal: 'sterling-silver',
  stone: 'blue-green',
  style: 'gemini',
  shape: 'oval',
  setting: 'bezel',
  band: 'thin',
  size: 7,
  ...defaultOpalPlacement,
}

export function applyRingStyle(config: RingConfig, styleId: RingConfig['style']): RingConfig {
  const style = ringStyles.find((option) => option.id === styleId) ?? ringStyles[0]!
  return {
    ...config,
    style: style.id,
    shape: style.shape,
    setting: style.setting,
    band: style.band,
  }
}

export function getRingStyleFit(
  styleId: RingConfig['style'],
  opal: Pick<BuilderOpal, 'visual'>
): RingStyleFit {
  const style = ringStyles.find((option) => option.id === styleId) ?? ringStyles[0]!
  const silhouette = opal.visual.silhouette
  const compatibleSilhouettes: Record<
    RingConfig['style'],
    readonly BuilderOpal['visual']['silhouette'][]
  > = {
    gemini: ['oval', 'elongated', 'round'],
    coral: ['cushion', 'heart', 'round'],
    'sun-moon': ['oval', 'round'],
    aurora: ['pear'],
    crown: ['oval', 'elongated', 'round', 'cushion'],
    dewdrop: ['oval', 'elongated', 'round', 'pear'],
    horizon: ['oval', 'elongated', 'round', 'cushion'],
    shell: ['heart', 'pear', 'round', 'oval'],
  }
  if (!compatibleSilhouettes[style.id].includes(silhouette)) {
    return {
      kind: 'incompatible',
      label: `Needs a different setting for this ${silhouette} outline`,
    }
  }

  const dimensions = opal.visual.dimensionsMm
  if (!dimensions) {
    return {
      kind: 'concept',
      label:
        style.id === opal.visual.recommendedStyle
          ? 'Our recommended setting for this opal'
          : 'Works with this opal’s shape',
    }
  }

  if (style.shape !== silhouette) {
    return { kind: 'adapted', label: `Adapted to ${silhouette} opal` }
  }

  const referenceDimensions: Record<RingConfig['style'], readonly [number, number]> = {
    aurora: [8, 10],
    coral: [10, 10],
    gemini: [8, 10],
    'sun-moon': [8, 10],
    crown: [12, 16],
    dewdrop: [5, 7],
    horizon: [7, 9],
    shell: [10, 10],
  }
  const [referenceWidth, referenceLength] = referenceDimensions[style.id]
  const withinReferenceProportions =
    Math.abs(dimensions.width / referenceWidth - 1) <= 0.1 &&
    Math.abs(dimensions.length / referenceLength - 1) <= 0.1

  return withinReferenceProportions
    ? { kind: 'original', label: 'Reference proportions' }
    : { kind: 'adapted', label: 'Adapted proportions' }
}

export function configWithOpal(
  config: RingConfig,
  opal: Pick<BuilderOpal, 'id' | 'renderStone' | 'visual'>
): RingConfig {
  const style =
    getRingStyleFit(config.style, opal).kind === 'incompatible'
      ? opal.visual.recommendedStyle
      : config.style
  return {
    ...applyRingStyle(
      { ...config, ...defaultOpalPlacement, opalId: opal.id, stone: opal.renderStone },
      style
    ),
    shape: shapeForOpal(opal),
  }
}

export function opalPhotoFitLabel(opal: BuilderOpal): string {
  return opal.visual.canonicalFace || opal.visual.contour
    ? 'Traced from this stone’s photo'
    : 'Colour from this stone’s photo'
}

export function shapeForOpal(opal: Pick<BuilderOpal, 'visual'>): RingConfig['shape'] {
  return opal.visual.silhouette === 'elongated' ? 'elongated' : opal.visual.silhouette
}

function labelFor<T extends string>(options: readonly ConfigOption<T>[], id: T): string {
  return options.find((option) => option.id === id)?.label ?? id
}

export function describeRingConfig(config: RingConfig, opalName?: string): string {
  return [
    opalName ??
      (config.opalId
        ? `${labelFor(shapes, config.shape)} ${labelFor(stones, config.stone).toLowerCase()} opal`
        : `${labelFor(shapes, config.shape)} opal (not chosen yet)`),
    `${labelFor(ringStyles, config.style)} design`,
    labelFor(metals, config.metal).toLowerCase(),
    `size ${config.size}`,
  ].join(', ')
}

const queryKeys: Record<keyof RingConfig, string> = {
  metal: 'm',
  stone: 'o',
  style: 'y',
  shape: 's',
  setting: 't',
  band: 'b',
  size: 'z',
  opalId: 'p',
  opalPositionX: 'px',
  opalPositionY: 'py',
  opalScale: 'ps',
  opalRotation: 'pr',
}

export function ringConfigToSearchParams(config: RingConfig): URLSearchParams {
  const params = new URLSearchParams()
  params.set(queryKeys.metal, config.metal)
  params.set(queryKeys.stone, config.stone)
  params.set(queryKeys.style, config.style)
  params.set(queryKeys.shape, config.shape)
  params.set(queryKeys.setting, config.setting)
  params.set(queryKeys.band, config.band)
  params.set(queryKeys.size, String(config.size))
  if (config.opalId) params.set(queryKeys.opalId, config.opalId)
  if (config.opalPositionX !== 0) params.set(queryKeys.opalPositionX, String(config.opalPositionX))
  if (config.opalPositionY !== 0) params.set(queryKeys.opalPositionY, String(config.opalPositionY))
  if (config.opalScale !== 1) params.set(queryKeys.opalScale, String(config.opalScale))
  if (config.opalRotation !== 0) params.set(queryKeys.opalRotation, String(config.opalRotation))
  return params
}

export function mergeRingConfigSearchParams(
  existing: URLSearchParams,
  config: RingConfig
): URLSearchParams {
  const merged = new URLSearchParams(existing)
  for (const key of Object.values(queryKeys)) merged.delete(key)
  for (const [key, value] of ringConfigToSearchParams(config)) merged.set(key, value)
  return merged
}

export function ringConfigFromRecord(values: Record<string, string | undefined>): RingConfig {
  function optionValue<T extends string>(
    options: readonly T[],
    value: string | undefined,
    fallback: T
  ): T {
    return options.some((option) => option === value) ? (value as T) : fallback
  }

  function boundedNumber(
    value: string | undefined,
    fallback: number,
    minimum: number,
    maximum: number
  ): number {
    if (value === undefined) return fallback
    const number = Number(value)
    return Number.isFinite(number) && number >= minimum && number <= maximum ? number : fallback
  }

  const requestedStyle = optionValue(styleIds, values[queryKeys.style], defaultRingConfig.style)
  const style = ringStyles.find((option) => option.id === requestedStyle) ?? ringStyles[0]!
  const opalId = z.string().trim().min(1).max(30).safeParse(values[queryKeys.opalId])
  const candidate = {
    metal: optionValue(metalIds, values[queryKeys.metal], defaultRingConfig.metal),
    stone: optionValue(stoneIds, values[queryKeys.stone], defaultRingConfig.stone),
    style: style.id,
    shape: optionValue(shapeIds, values[queryKeys.shape], style.shape),
    setting: style.setting,
    band: style.band,
    size: boundedNumber(values[queryKeys.size], defaultRingConfig.size, 4, 13),
    opalId: opalId.success ? opalId.data : undefined,
    opalPositionX: boundedNumber(
      values[queryKeys.opalPositionX],
      defaultRingConfig.opalPositionX,
      -0.45,
      0.45
    ),
    opalPositionY: boundedNumber(
      values[queryKeys.opalPositionY],
      defaultRingConfig.opalPositionY,
      -0.45,
      0.45
    ),
    opalScale: boundedNumber(values[queryKeys.opalScale], defaultRingConfig.opalScale, 1, 2.25),
    opalRotation: boundedNumber(
      values[queryKeys.opalRotation],
      defaultRingConfig.opalRotation,
      -180,
      180
    ),
  }
  return ringConfigSchema.parse(candidate)
}
