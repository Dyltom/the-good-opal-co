import {
  CanvasTexture,
  Color,
  LinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import type { BuilderOpal, RingConfig } from './config'

export type StudioBackdropId = 'gallery' | 'slate' | 'daylight'
export type MetalFinishId = 'polished' | 'satin' | 'hammered'
export type BandWidthId = 'slim' | 'classic' | 'bold'
export type RecessFinishId = 'patina' | 'bright'

export interface BandWidthPreset {
  id: BandWidthId
  label: string
  mmLabel: string
  detail: string
  widthScale: number
}

export const bandWidthPresets: Readonly<Record<BandWidthId, BandWidthPreset>> = {
  slim: {
    id: 'slim',
    label: 'Slim',
    mmLabel: '2.0 mm',
    detail: 'Delicate, light-wearing band that lets the opal take centre stage',
    widthScale: 0.78,
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    mmLabel: '2.8 mm',
    detail: 'Our studio reference proportion balanced for everyday wear',
    widthScale: 1,
  },
  bold: {
    id: 'bold',
    label: 'Bold',
    mmLabel: '4.0 mm',
    detail: 'Substantial heirloom shank with extra presence and weight',
    widthScale: 1.32,
  },
}

export const bandWidthList: readonly BandWidthPreset[] = [
  bandWidthPresets.slim,
  bandWidthPresets.classic,
  bandWidthPresets.bold,
]

export interface RecessFinishPreset {
  id: RecessFinishId
  label: string
  detail: string
}

export const recessFinishPresets: Readonly<Record<RecessFinishId, RecessFinishPreset>> = {
  patina: {
    id: 'patina',
    label: 'Oxidised patina',
    detail: 'Hand-darkened bezel recesses that frame opal fire and granules',
  },
  bright: {
    id: 'bright',
    label: 'Bright clean',
    detail: 'Un-oxidised precious metal throughout for a uniform luminous glow',
  },
}

export const recessFinishList: readonly RecessFinishPreset[] = [
  recessFinishPresets.patina,
  recessFinishPresets.bright,
]

export interface MetalFinishPreset {
  id: MetalFinishId
  label: string
  detail: string
  roughnessMultiplier: number
  clearcoat: number
  clearcoatRoughness: number
  bumpScale: number
  normalVariationMultiplier: number
}

export const metalFinishPresets: Readonly<Record<MetalFinishId, MetalFinishPreset>> = {
  polished: {
    id: 'polished',
    label: 'High polish',
    detail: 'Mirror-bright freshly buffed lustre',
    roughnessMultiplier: 0.86,
    clearcoat: 0.34,
    clearcoatRoughness: 0.08,
    bumpScale: 0.0007,
    normalVariationMultiplier: 0.18,
  },
  satin: {
    id: 'satin',
    label: 'Satin brushed',
    detail: 'Soft velvety matte sheen',
    roughnessMultiplier: 1.72,
    clearcoat: 0.04,
    clearcoatRoughness: 0.42,
    bumpScale: 0.0038,
    normalVariationMultiplier: 0.36,
  },
  hammered: {
    id: 'hammered',
    label: 'Hand-hammered',
    detail: 'Organic planished facets that catch light',
    roughnessMultiplier: 1.08,
    clearcoat: 0.18,
    clearcoatRoughness: 0.16,
    bumpScale: 0.0115,
    normalVariationMultiplier: 1.95,
  },
}

export const metalFinishList: readonly MetalFinishPreset[] = [
  metalFinishPresets.polished,
  metalFinishPresets.satin,
  metalFinishPresets.hammered,
]

export interface StudioBackdropPreset {
  id: StudioBackdropId
  label: string
  detail: string
  canvasBackground: string
  containerBgClass: string
  envDomeColor: string
  isDark: boolean
  shadowOpacity: number
  shadowColor: string
  exposure: number
  ambientIntensity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  keyColor: string
  keyIntensity: number
  keyPosition: readonly [number, number, number]
  fillColor: string
  fillIntensity: number
  rimColor: string
  rimIntensity: number
}

export const studioBackdropPresets: Readonly<Record<StudioBackdropId, StudioBackdropPreset>> = {
  gallery: {
    id: 'gallery',
    label: 'Gallery',
    detail: 'Soft warm linen studio',
    canvasBackground: '#ebe6dd',
    containerBgClass: 'bg-[#ebe6dd]',
    envDomeColor: '#c2bab0',
    isDark: false,
    shadowOpacity: 0.17,
    shadowColor: '#2c251d',
    exposure: 1.0,
    ambientIntensity: 0.24,
    hemiSky: '#fbf7f0',
    hemiGround: '#b5aa99',
    hemiIntensity: 0.62,
    keyColor: '#fffaf2',
    keyIntensity: 1.35,
    keyPosition: [1.8, 8.2, 2.4],
    fillColor: '#eef5f8',
    fillIntensity: 0.58,
    rimColor: '#fff2de',
    rimIntensity: 0.44,
  },
  slate: {
    id: 'slate',
    label: 'Dark slate',
    detail: 'Deep stone to highlight opal fire',
    canvasBackground: '#1b1d21',
    containerBgClass: 'bg-[#1b1d21]',
    envDomeColor: '#7f858f',
    isDark: true,
    shadowOpacity: 0.34,
    shadowColor: '#050608',
    exposure: 1.04,
    ambientIntensity: 0.18,
    hemiSky: '#e8eff6',
    hemiGround: '#545a65',
    hemiIntensity: 0.54,
    keyColor: '#fff8ee',
    keyIntensity: 1.55,
    keyPosition: [1.9, 8.0, 2.6],
    fillColor: '#dcecf6',
    fillIntensity: 0.64,
    rimColor: '#ffe7c7',
    rimIntensity: 0.56,
  },
  daylight: {
    id: 'daylight',
    label: 'Sunlit',
    detail: 'Warm Australian daylight',
    canvasBackground: '#f0e4ce',
    containerBgClass: 'bg-[#f0e4ce]',
    envDomeColor: '#decfa9',
    isDark: false,
    shadowOpacity: 0.21,
    shadowColor: '#3d2d1b',
    exposure: 1.03,
    ambientIntensity: 0.24,
    hemiSky: '#fff6e4',
    hemiGround: '#c6b190',
    hemiIntensity: 0.66,
    keyColor: '#ffe9c6',
    keyIntensity: 1.65,
    keyPosition: [2.5, 7.6, 2.2],
    fillColor: '#e4f2fb',
    fillIntensity: 0.52,
    rimColor: '#ffdfb0',
    rimIntensity: 0.48,
  },
}

export const studioBackdropList: readonly StudioBackdropPreset[] = [
  studioBackdropPresets.gallery,
  studioBackdropPresets.slate,
  studioBackdropPresets.daylight,
]

export interface MetalSurfaceMaps {
  roughnessMap: CanvasTexture
  bumpMap: CanvasTexture
  dispose: () => void
}

function seededUnit(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return value - Math.floor(value)
}

export function createHandForgedMetalMaps(
  seed = 19,
  finish: MetalFinishId = 'polished'
): MetalSurfaceMaps | null {
  if (typeof document === 'undefined') return null

  const size = 256
  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const roughCtx = roughCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bumpCtx = bumpCanvas.getContext('2d')

  if (!roughCtx || !bumpCtx) return null

  roughCtx.fillStyle = finish === 'satin' ? 'rgb(232, 232, 232)' : 'rgb(218, 218, 218)'
  roughCtx.fillRect(0, 0, size, size)

  bumpCtx.fillStyle = 'rgb(128, 128, 128)'
  bumpCtx.fillRect(0, 0, size, size)

  if (finish === 'hammered') {
    for (let index = 0; index < 88; index += 1) {
      const x = seededUnit(seed + index * 3.71) * size
      const y = seededUnit(seed + index * 7.19) * size
      const rx = 12 + seededUnit(seed + index * 11.23) * 18
      const ry = rx * (0.68 + seededUnit(seed + index * 5.47) * 0.52)
      const angle = seededUnit(seed + index * 9.83) * Math.PI

      bumpCtx.save()
      bumpCtx.translate(x, y)
      bumpCtx.rotate(angle)
      bumpCtx.scale(1, ry / rx)
      const dimple = bumpCtx.createRadialGradient(0, 0, 0, 0, 0, rx)
      dimple.addColorStop(0, 'rgba(52, 52, 52, 0.55)')
      dimple.addColorStop(0.68, 'rgba(132, 132, 132, 0.18)')
      dimple.addColorStop(0.9, 'rgba(205, 205, 205, 0.42)')
      dimple.addColorStop(1, 'rgba(128, 128, 128, 0)')
      bumpCtx.fillStyle = dimple
      bumpCtx.beginPath()
      bumpCtx.arc(0, 0, rx, 0, Math.PI * 2)
      bumpCtx.fill()
      bumpCtx.restore()

      const rGrad = roughCtx.createRadialGradient(x, y, 0, x, y, rx)
      rGrad.addColorStop(0, 'rgba(186, 186, 186, 0.25)')
      rGrad.addColorStop(1, 'rgba(225, 225, 225, 0)')
      roughCtx.fillStyle = rGrad
      roughCtx.fillRect(0, 0, size, size)
    }
  } else {
    for (let index = 0; index < 42; index += 1) {
      const x = seededUnit(seed + index * 3.17) * size
      const y = seededUnit(seed + index * 7.31) * size
      const radius = 18 + seededUnit(seed + index * 11.43) * 34
      const bright = seededUnit(seed + index * 5.71) > 0.45

      const rGrad = roughCtx.createRadialGradient(x, y, 0, x, y, radius)
      rGrad.addColorStop(0, bright ? 'rgba(182, 182, 182, 0.22)' : 'rgba(248, 248, 248, 0.2)')
      rGrad.addColorStop(1, 'rgba(218, 218, 218, 0)')
      roughCtx.fillStyle = rGrad
      roughCtx.fillRect(0, 0, size, size)

      const bGrad = bumpCtx.createRadialGradient(x, y, 0, x, y, radius)
      bGrad.addColorStop(0, bright ? 'rgba(154, 154, 154, 0.24)' : 'rgba(102, 102, 102, 0.24)')
      bGrad.addColorStop(1, 'rgba(128, 128, 128, 0)')
      bumpCtx.fillStyle = bGrad
      bumpCtx.fillRect(0, 0, size, size)
    }
  }

  const strokeCount = finish === 'satin' ? 320 : 140
  roughCtx.lineCap = 'round'
  bumpCtx.lineCap = 'round'
  for (let index = 0; index < strokeCount; index += 1) {
    const y = seededUnit(seed + 200 + index * 4.13) * size
    const x = seededUnit(seed + 400 + index * 6.79) * size
    const length =
      finish === 'satin'
        ? 44 + seededUnit(seed + 600 + index * 2.91) * 96
        : 18 + seededUnit(seed + 600 + index * 2.91) * 58
    const angle =
      (seededUnit(seed + 800 + index * 8.17) - 0.5) * (finish === 'satin' ? 0.08 : 0.28)
    const alpha =
      (finish === 'satin' ? 0.08 : 0.04) + seededUnit(seed + 1000 + index * 1.37) * 0.09
    const lighter = index % 2 === 0

    roughCtx.strokeStyle = lighter
      ? `rgba(250, 250, 250, ${alpha.toFixed(3)})`
      : `rgba(165, 165, 165, ${alpha.toFixed(3)})`
    roughCtx.lineWidth = finish === 'satin' ? 0.9 : 0.7 + (index % 3) * 0.35
    roughCtx.beginPath()
    roughCtx.moveTo(x, y)
    roughCtx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    roughCtx.stroke()

    bumpCtx.strokeStyle = lighter
      ? `rgba(158, 158, 158, ${(alpha * 0.95).toFixed(3)})`
      : `rgba(98, 98, 98, ${(alpha * 0.95).toFixed(3)})`
    bumpCtx.lineWidth = finish === 'satin' ? 0.85 : 0.65 + (index % 2) * 0.35
    bumpCtx.beginPath()
    bumpCtx.moveTo(x, y)
    bumpCtx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    bumpCtx.stroke()
  }

  const roughnessMap = new CanvasTexture(roughCanvas)
  roughnessMap.wrapS = RepeatWrapping
  roughnessMap.wrapT = RepeatWrapping
  roughnessMap.repeat.set(finish === 'hammered' ? 4 : 3, finish === 'hammered' ? 2 : 3)
  roughnessMap.minFilter = LinearFilter
  roughnessMap.magFilter = LinearFilter
  roughnessMap.needsUpdate = true

  const bumpMap = new CanvasTexture(bumpCanvas)
  bumpMap.wrapS = RepeatWrapping
  bumpMap.wrapT = RepeatWrapping
  bumpMap.repeat.set(finish === 'hammered' ? 4 : 3, finish === 'hammered' ? 2 : 3)
  bumpMap.minFilter = LinearFilter
  bumpMap.magFilter = LinearFilter
  bumpMap.needsUpdate = true

  return {
    roughnessMap,
    bumpMap,
    dispose: () => {
      roughnessMap.dispose()
      bumpMap.dispose()
    },
  }
}

export interface StudioSurfaceMaps {
  map: CanvasTexture
  bumpMap: CanvasTexture
  alphaMap: CanvasTexture
  dispose: () => void
}

export function createStudioSurfaceTextures(backdrop: StudioBackdropId): StudioSurfaceMaps | null {
  if (typeof document === 'undefined') return null

  const size = 512
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const colorCtx = colorCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bumpCtx = bumpCanvas.getContext('2d')

  const alphaCanvas = document.createElement('canvas')
  alphaCanvas.width = size
  alphaCanvas.height = size
  const alphaCtx = alphaCanvas.getContext('2d')

  if (!colorCtx || !bumpCtx || !alphaCtx) return null

  const preset = studioBackdropPresets[backdrop]
  colorCtx.fillStyle = preset.canvasBackground
  colorCtx.fillRect(0, 0, size, size)

  bumpCtx.fillStyle = 'rgb(128, 128, 128)'
  bumpCtx.fillRect(0, 0, size, size)

  const seed = backdrop === 'slate' ? 73 : backdrop === 'daylight' ? 41 : 17

  for (let index = 0; index < 85; index += 1) {
    const x = seededUnit(seed + index * 4.31) * size
    const y = seededUnit(seed + index * 8.17) * size
    const radius = 26 + seededUnit(seed + index * 6.53) * 84
    const light = seededUnit(seed + index * 2.93) > 0.48

    const grad = colorCtx.createRadialGradient(x, y, 0, x, y, radius)
    if (backdrop === 'slate') {
      grad.addColorStop(0, light ? 'rgba(42, 46, 54, 0.22)' : 'rgba(15, 17, 20, 0.26)')
      grad.addColorStop(1, 'rgba(27, 29, 33, 0)')
    } else if (backdrop === 'daylight') {
      grad.addColorStop(0, light ? 'rgba(255, 248, 234, 0.30)' : 'rgba(210, 192, 164, 0.22)')
      grad.addColorStop(1, 'rgba(240, 228, 206, 0)')
    } else {
      grad.addColorStop(0, light ? 'rgba(252, 249, 244, 0.30)' : 'rgba(206, 198, 186, 0.20)')
      grad.addColorStop(1, 'rgba(235, 230, 221, 0)')
    }
    colorCtx.fillStyle = grad
    colorCtx.fillRect(0, 0, size, size)

    const bGrad = bumpCtx.createRadialGradient(x, y, 0, x, y, radius * 0.7)
    bGrad.addColorStop(0, light ? 'rgba(150, 150, 150, 0.20)' : 'rgba(106, 106, 106, 0.20)')
    bGrad.addColorStop(1, 'rgba(128, 128, 128, 0)')
    bumpCtx.fillStyle = bGrad
    bumpCtx.fillRect(0, 0, size, size)
  }

  // Ultra-fine matte mineral micro-grain (zero distracting scratches or bright dust dots)
  for (let index = 0; index < 360; index += 1) {
    const x = seededUnit(seed + 1200 + index * 3.73) * size
    const y = seededUnit(seed + 1800 + index * 5.19) * size
    const r = 0.5 + seededUnit(seed + 2400 + index * 1.91) * 1.05
    const light = index % 3 === 0

    colorCtx.fillStyle =
      backdrop === 'slate'
        ? light
          ? 'rgba(66, 72, 82, 0.08)'
          : 'rgba(12, 13, 16, 0.14)'
        : light
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(155, 145, 132, 0.09)'
    colorCtx.beginPath()
    colorCtx.arc(x, y, r, 0, Math.PI * 2)
    colorCtx.fill()

    bumpCtx.fillStyle = light ? 'rgba(154, 154, 154, 0.22)' : 'rgba(102, 102, 102, 0.22)'
    bumpCtx.beginPath()
    bumpCtx.arc(x, y, r * 1.1, 0, Math.PI * 2)
    bumpCtx.fill()
  }

  const alphaGrad = alphaCtx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.14,
    size * 0.5,
    size * 0.5,
    size * 0.49
  )
  alphaGrad.addColorStop(0, 'rgb(255, 255, 255)')
  alphaGrad.addColorStop(0.58, 'rgb(220, 220, 220)')
  alphaGrad.addColorStop(0.84, 'rgb(70, 70, 70)')
  alphaGrad.addColorStop(1, 'rgb(0, 0, 0)')
  alphaCtx.fillStyle = alphaGrad
  alphaCtx.fillRect(0, 0, size, size)

  const map = new CanvasTexture(colorCanvas)
  map.colorSpace = SRGBColorSpace
  map.minFilter = LinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true

  const bumpMap = new CanvasTexture(bumpCanvas)
  bumpMap.minFilter = LinearFilter
  bumpMap.magFilter = LinearFilter
  bumpMap.needsUpdate = true

  const alphaMap = new CanvasTexture(alphaCanvas)
  alphaMap.minFilter = LinearFilter
  alphaMap.magFilter = LinearFilter
  alphaMap.needsUpdate = true

  return {
    map,
    bumpMap,
    alphaMap,
    dispose: () => {
      map.dispose()
      bumpMap.dispose()
      alphaMap.dispose()
    },
  }
}

export function createStudioSoftShadowTexture(shadowColor: string): CanvasTexture | null {
  if (typeof document === 'undefined') return null

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const parsed = new Color(shadowColor)
  const r = Math.round(parsed.r * 255)
  const g = Math.round(parsed.g * 255)
  const b = Math.round(parsed.b * 255)

  // Smooth multi-stop Gaussian falloff — zero hard edges or shadow-map teeth
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.02,
    size * 0.5,
    size * 0.5,
    size * 0.49
  )
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.96)`)
  grad.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, 0.72)`)
  grad.addColorStop(0.46, `rgba(${r}, ${g}, ${b}, 0.34)`)
  grad.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, 0.10)`)
  grad.addColorStop(0.9, `rgba(${r}, ${g}, ${b}, 0.02)`)
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)

  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

/**
 * Photorealistic soft ring-loop + bezel tabletop shadow for 3/4 and Loupe views
 * where the ring rests naturally on its side on the studio surface.
 */
export function createRingLoopShadowTexture(shadowColor: string): CanvasTexture | null {
  if (typeof document === 'undefined') return null

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const parsed = new Color(shadowColor)
  const r = Math.round(parsed.r * 255)
  const g = Math.round(parsed.g * 255)
  const b = Math.round(parsed.b * 255)

  ctx.clearRect(0, 0, size, size)

  // Soft diffused interior bounce occlusion inside the ring loop
  const fillGrad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.54,
    size * 0.04,
    size * 0.5,
    size * 0.54,
    size * 0.44
  )
  fillGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.24)`)
  fillGrad.addColorStop(0.58, `rgba(${r}, ${g}, ${b}, 0.14)`)
  fillGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
  ctx.fillStyle = fillGrad
  ctx.fillRect(0, 0, size, size)

  // Soft annular contact shadow directly under the circular shank rim
  const loopCx = size * 0.5
  const loopCy = size * 0.54
  const loopRadius = size * 0.275
  const rings: readonly [number, number][] = [
    [size * 0.125, 0.12],
    [size * 0.085, 0.2],
    [size * 0.052, 0.3],
    [size * 0.028, 0.42],
  ]
  for (const [lineWidth, alpha] of rings) {
    ctx.beginPath()
    ctx.arc(loopCx, loopCy, loopRadius, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }

  // Soft elliptical shadow pad cast beneath the raised opal bezel at +Y (top of canvas)
  const headGrad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.23,
    size * 0.02,
    size * 0.5,
    size * 0.23,
    size * 0.22
  )
  headGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.52)`)
  headGrad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, 0.26)`)
  headGrad.addColorStop(0.76, `rgba(${r}, ${g}, ${b}, 0.08)`)
  headGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
  ctx.fillStyle = headGrad
  ctx.fillRect(0, 0, size, size)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export type EngravingFontId = 'serif' | 'sans'

export const hallmarkLabels: Readonly<Record<RingConfig['metal'], string>> = {
  'sterling-silver': '925  ·  THE GOOD OPAL CO',
  '9ct-gold': '375  ·  THE GOOD OPAL CO',
  '14k-gold': '14K  ·  THE GOOD OPAL CO',
  '18k-gold': '18K  ·  THE GOOD OPAL CO',
  'white-gold': '375 WG  ·  THE GOOD OPAL CO',
  'rose-gold': '375 RG  ·  THE GOOD OPAL CO',
  platinum: 'PT950  ·  THE GOOD OPAL CO',
}

const shortStampLabels: Record<RingConfig['metal'], string> = {
  'sterling-silver': '925',
  '9ct-gold': '375',
  '14k-gold': '14K',
  '18k-gold': '18K',
  'white-gold': '375',
  'rose-gold': '375',
  platinum: 'PT950',
}

export function createHallmarkTexture(
  metal: RingConfig['metal'],
  customEngraving?: string,
  engravingFont: EngravingFontId = 'serif'
): CanvasTexture | null {
  if (typeof document === 'undefined') return null

  const cleaned = (customEngraving ?? '').trim().slice(0, 20)
  const hasCustom = cleaned.length > 0

  const canvas = document.createElement('canvas')
  canvas.width = hasCustom ? 1024 : 768
  canvas.height = hasCustom ? 128 : 96
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  // Flip horizontally so text reads cleanly left-to-right on the inner BackSide cylinder wall
  ctx.translate(canvas.width, 0)
  ctx.scale(-1, 1)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  if (!hasCustom) {
    ctx.font = '600 32px Georgia, serif'
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
    ctx.fillText(hallmarkLabels[metal], canvas.width / 2, canvas.height / 2 + 2)
    ctx.fillStyle = 'rgba(18, 16, 14, 0.62)'
    ctx.fillText(hallmarkLabels[metal], canvas.width / 2, canvas.height / 2)
  } else {
    const inscription =
      engravingFont === 'sans' ? cleaned.toUpperCase() : cleaned
    const fullStamp = `${shortStampLabels[metal]}  ·  ${inscription}`
    const fontSize = fullStamp.length > 20 ? 46 : 54
    ctx.font =
      engravingFont === 'serif'
        ? `italic 600 ${fontSize}px Georgia, "Times New Roman", serif`
        : `600 ${fontSize - 4}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`

    // Subtle lower-edge metallic bevel highlight + crisp laser-engraved recessed core
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)'
    ctx.fillText(fullStamp, canvas.width / 2, canvas.height / 2 + 2.5)
    ctx.fillStyle = 'rgba(12, 10, 8, 0.90)'
    ctx.fillText(fullStamp, canvas.width / 2, canvas.height / 2)
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

const fallbackPalettes: Record<
  RingConfig['stone'],
  { base: string; body: string; flashes: readonly string[] }
> = {
  'blue-green': {
    base: '#cce7de',
    body: '#3da9aa',
    flashes: ['#1ad8ee', '#3ff094', '#396bff', '#ffd34f'],
  },
  sunset: {
    base: '#eadbcf',
    body: '#d08d7b',
    flashes: ['#ff4b48', '#ffae33', '#f5ef58', '#52dfb0', '#8c79ff'],
  },
  lightning: {
    base: '#122233',
    body: '#091522',
    flashes: ['#12d9f2', '#3ef28c', '#3c5cff', '#ff4f8b', '#ffcb42'],
  },
  crystal: {
    base: '#e5ece7',
    body: '#b4d6d1',
    flashes: ['#5ee0ff', '#6ef0a4', '#ffd85a', '#ff798d', '#a98dff'],
  },
}

export function createRealisticOpalCanvasTexture(
  stone: RingConfig['stone'],
  selectedOpal?: BuilderOpal
): CanvasTexture {
  const palette = fallbackPalettes[stone]
  const seed = selectedOpal?.visual.patternSeed ?? 19
  const bodyColour = selectedOpal?.visual.bodyColour ?? palette.body
  const flashColours = selectedOpal?.visual.flashColours ?? palette.flashes

  const body = new Color(bodyColour)
  const deepBody = body.clone().multiplyScalar(0.68).getStyle()
  const luminousCore = body.clone().lerp(new Color('#edf5f2'), 0.36).getStyle()

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const context = canvas.getContext('2d')

  if (!context) return new CanvasTexture(canvas)

  const baseGradient = context.createRadialGradient(232, 218, 28, 256, 256, 320)
  baseGradient.addColorStop(0, luminousCore)
  baseGradient.addColorStop(0.58, bodyColour)
  baseGradient.addColorStop(1, deepBody)
  context.fillStyle = baseGradient
  context.fillRect(0, 0, 512, 512)

  for (let index = 0; index < 14; index += 1) {
    const x = (0.12 + seededUnit(seed + index * 5.13) * 0.76) * 512
    const y = (0.12 + seededUnit(seed + index * 9.27) * 0.76) * 512
    const rx = (0.12 + seededUnit(seed + index * 13.7) * 0.2) * 512
    const ry = rx * (0.55 + seededUnit(seed + index * 3.91) * 0.7)
    const angle = seededUnit(seed + index * 17.3) * Math.PI
    const colour = flashColours[(index + seed) % flashColours.length] ?? flashColours[0]

    context.save()
    context.translate(x, y)
    context.rotate(angle)
    context.scale(1, ry / rx)
    const grad = context.createRadialGradient(0, 0, 0, 0, 0, rx)
    grad.addColorStop(0, `${colour}d8`)
    grad.addColorStop(0.42, `${colour}78`)
    grad.addColorStop(1, `${colour}00`)
    context.fillStyle = grad
    context.beginPath()
    context.arc(0, 0, rx, 0, Math.PI * 2)
    context.fill()
    context.restore()
  }

  context.globalCompositeOperation = 'screen'
  for (let index = 0; index < 36; index += 1) {
    const cx = (0.08 + seededUnit(seed + 100 + index * 6.41) * 0.84) * 512
    const cy = (0.08 + seededUnit(seed + 200 + index * 8.19) * 0.84) * 512
    const radius = 12 + seededUnit(seed + 300 + index * 4.73) * 34
    const sides = 4 + (index % 3)
    const rotation = seededUnit(seed + 400 + index * 11.1) * Math.PI * 2
    const colour = flashColours[(index * 2 + seed) % flashColours.length] ?? flashColours[0]

    context.save()
    context.translate(cx, cy)
    context.rotate(rotation)
    const cellGrad = context.createLinearGradient(-radius, -radius, radius, radius)
    cellGrad.addColorStop(0, `${colour}aa`)
    cellGrad.addColorStop(0.55, `${colour}44`)
    cellGrad.addColorStop(1, `${colour}00`)
    context.fillStyle = cellGrad
    context.beginPath()
    for (let vertex = 0; vertex < sides; vertex += 1) {
      const a = (vertex / sides) * Math.PI * 2
      const jitter = 0.72 + seededUnit(seed + index * 31 + vertex * 7) * 0.45
      const px = Math.cos(a) * radius * jitter
      const py = Math.sin(a) * radius * jitter * 0.72
      if (vertex === 0) context.moveTo(px, py)
      else context.lineTo(px, py)
    }
    context.closePath()
    context.fill()
    context.restore()
  }

  for (let index = 0; index < 64; index += 1) {
    const x = (0.06 + seededUnit(seed + 500 + index * 7.11) * 0.88) * 512
    const y = (0.06 + seededUnit(seed + 700 + index * 3.77) * 0.88) * 512
    const rx = 2.5 + seededUnit(seed + 900 + index * 5.29) * 7.5
    const ry = 1.5 + seededUnit(seed + 1100 + index * 2.63) * 4.5
    const angle = seededUnit(seed + 1300 + index * 9.4) * Math.PI
    const colour = flashColours[(index + seed) % flashColours.length] ?? flashColours[0]

    context.fillStyle = index % 4 === 0 ? '#ffffffbb' : `${colour}c4`
    context.beginPath()
    context.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
    context.fill()
  }

  context.globalCompositeOperation = 'soft-light'
  const veil = context.createRadialGradient(210, 190, 12, 256, 256, 265)
  veil.addColorStop(0, 'rgba(255, 255, 255, 0.35)')
  veil.addColorStop(0.7, 'rgba(235, 245, 242, 0.08)')
  veil.addColorStop(1, 'rgba(10, 20, 30, 0.28)')
  context.fillStyle = veil
  context.fillRect(0, 0, 512, 512)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.repeat.set(1.06, 1.06)
  texture.needsUpdate = true
  return texture
}
