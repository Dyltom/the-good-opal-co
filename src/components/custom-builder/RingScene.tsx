'use client'

/* eslint-disable react/no-unknown-property -- React Three Fiber JSX maps these props to Three.js objects. */

import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
  type RefObject,
} from 'react'
import { Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CatmullRomCurve3,
  ClampToEdgeWrapping,
  Color,
  Float32BufferAttribute,
  LinearFilter,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PCFShadowMap,
  SRGBColorSpace,
  SphereGeometry,
  TubeGeometry,
  type Texture,
  TextureLoader,
  type Group,
  Vector3,
} from 'three'
import {
  bandWidthPresets,
  createHallmarkTexture,
  createHandForgedMetalMaps,
  createRealisticOpalCanvasTexture,
  createStudioSoftShadowTexture,
  createStudioSurfaceTextures,
  metalFinishPresets,
  studioBackdropPresets,
  type BandWidthId,
  type EngravingFontId,
  type MetalFinishId,
  type MetalSurfaceMaps,
  type RecessFinishId,
  type StudioBackdropId,
} from './procedural-textures'
import {
  computePlacedPhotoCrop,
  computePhotoTextureTransform,
  constrainPhotoPlacementRotation,
} from '@/lib/custom-builder/photo-crop'
import {
  getBuilderOpalPhotoSamplingDimensions,
  getBuilderOpalPhotoSource,
} from '@/lib/custom-builder/opal-photo-source'
import type { BuilderStoneContourV1 } from '@/lib/custom-builder/stone-contour'
import type { RingRenderModelSelection } from '@/lib/custom-builder/ring-render-model'
import {
  getRingStyleReferenceOpal,
  ringStyleGeometryProfiles,
  type BezelLipProfileKnot,
  type BuilderOpal,
  type RingConfig,
} from './config'
import {
  applyHandmadeBeadVariation,
  cameraPositions,
  cameraUpVectors,
  coalesceOverlappingHaloBeads,
  evenlySpacedOutlinePoints,
  fuseContactingHaloBeads,
  getBezelWallContourPoints,
  getBezelLipContactZ,
  getCabochonDepthProfile,
  getCameraPosition,
  getDShankCrossSection,
  getForgedMetalTone,
  getGrainDerivedHaloSupportOutline,
  getHaloStoneContour,
  getOpalSettleTransform,
  getOpalSettleStartOffset,
  getPatinaGrooveProfile,
  getProfiledBezelLipRings,
  getRenderedStoneAspect,
  getRingFramingTarget,
  getRingShankCapTopology,
  getRingShankCurve,
  getRingShankLandmarks,
  getSolderGrainTone,
  getShoulderBlendProgress,
  getRenderableOpalDepthMm,
  getStyleBeadCount,
  getSettingShoulderHalfWidth,
  getSettingPlacement,
  getStoneDimensions,
  outlinePoint,
  soldStyleOutlinePoint,
  settingRotationX,
  type CabochonDepthProfile,
  type CameraVector,
  type HaloSupportContourPoint,
  type HandmadeBeadPoint,
  type StoneDimensions,
} from './geometry'
import { applyForgedNormalVariation } from './forged-surface'
import {
  getApprovedAssetAnchorTransform,
  getApprovedAssetFraming,
  getApprovedAssetJoinTranslation,
  type ApprovedAssetFraming,
} from './approved-asset'

export type RingView = 'three-quarter' | 'front' | 'profile' | 'inside' | 'macro'
export type {
  BandWidthId,
  EngravingFontId,
  MetalFinishId,
  RecessFinishId,
  StudioBackdropId,
} from './procedural-textures'

const insideCameraPosition: CameraVector = [-0.24, 3.05, 3.92]
const insideCameraUp: CameraVector = [0, 1, 0]
const macroCameraPosition: CameraVector = [-0.56, 3.72, 1.88]
const macroCameraUp: CameraVector = [0, 0, -1]

function getSceneCameraPosition(view: RingView, width: number, height: number): CameraVector {
  if (view === 'inside') {
    const aspect = width / Math.max(1, height)
    const scale = aspect < 0.9 ? 1.18 : 1
    return [
      insideCameraPosition[0] * scale,
      insideCameraPosition[1] * scale,
      insideCameraPosition[2] * scale,
    ]
  }
  if (view === 'macro') {
    const aspect = width / Math.max(1, height)
    const scale = aspect < 0.9 ? 1.16 : 1
    return [
      macroCameraPosition[0] * scale,
      macroCameraPosition[1] * scale,
      macroCameraPosition[2] * scale,
    ]
  }
  return getCameraPosition(view, width, height)
}

function getSceneCameraBasePosition(view: RingView): CameraVector {
  if (view === 'inside') return insideCameraPosition
  if (view === 'macro') return macroCameraPosition
  return cameraPositions[view]
}

function getSceneCameraUp(view: RingView): CameraVector {
  if (view === 'inside') return insideCameraUp
  if (view === 'macro') return macroCameraUp
  return cameraUpVectors[view]
}

interface RingSceneProps {
  approvedAssetResetKey?: string
  backdrop?: StudioBackdropId
  bandWidth?: BandWidthId
  config: RingConfig
  allowMotion: boolean
  engravingFont?: EngravingFontId
  engravingText?: string
  lightAngle?: number
  lowPowerMode?: boolean
  metalFinish?: MetalFinishId
  onCanvasReady?: (canvas: HTMLCanvasElement) => void
  onContextLost: () => void
  onContextRestored?: () => void
  onApprovedAssetFailure?: () => void
  onRenderReady?: () => void
  recessFinish?: RecessFinishId
  reduceMotion?: boolean
  renderModel: RingRenderModelSelection
  selectedOpal?: BuilderOpal
  view: RingView
  zoomEnabled?: boolean
}

interface ApprovedAssetErrorBoundaryProps {
  children: ReactNode
  fallback: ReactNode
  onFailure?: () => void
  resetKey: string
}

interface ApprovedAssetErrorBoundaryState {
  failed: boolean
}

class ApprovedAssetErrorBoundary extends Component<
  ApprovedAssetErrorBoundaryProps,
  ApprovedAssetErrorBoundaryState
> {
  override state: ApprovedAssetErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): ApprovedAssetErrorBoundaryState {
    return { failed: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(
      'Approved ring asset failed; using procedural concept:',
      error,
      info.componentStack
    )
    this.props.onFailure?.()
  }

  override componentDidUpdate(previousProps: ApprovedAssetErrorBoundaryProps) {
    if (this.state.failed && previousProps.resetKey !== this.props.resetKey) {
      this.setState({ failed: false })
    }
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

const metalColours: Record<RingConfig['metal'], string> = {
  'sterling-silver': '#d8dadd',
  '9ct-gold': '#d8ccb0',
  '14k-gold': '#dac696',
  '18k-gold': '#dfc17c',
  'white-gold': '#dedbd3',
  'rose-gold': '#d6b2a4',
  platinum: '#cfd3d8',
}

function useMetalSurfaceMaps(finish: MetalFinishId): MetalSurfaceMaps | null {
  const maps = useMemo(() => createHandForgedMetalMaps(19, finish), [finish])
  useEffect(() => () => maps?.dispose(), [maps])
  return maps
}

const opalPalettes: Record<
  RingConfig['stone'],
  { base: string; body: string; flashes: readonly string[] }
> = {
  'blue-green': {
    base: '#cce7de',
    body: '#6cc9c1',
    flashes: ['#2fd7e5', '#55ef9a', '#406dff', '#ffd34f'],
  },
  sunset: {
    base: '#eadbcf',
    body: '#d99a86',
    flashes: ['#ff4b48', '#ffae33', '#f5ef58', '#60dcb0', '#8c79ff'],
  },
  lightning: {
    base: '#182939',
    body: '#0b1724',
    flashes: ['#16d7ef', '#43ef8f', '#405dff', '#ff4f8b', '#ffcb42'],
  },
  crystal: {
    base: '#e5ece7',
    body: '#b8d9d3',
    flashes: ['#6fe1ff', '#79f0ad', '#ffd85a', '#ff798d', '#a98dff'],
  },
}

function CameraPreset({
  distance,
  target,
  view,
}: {
  distance?: number
  target: CameraVector
  view: RingView
}) {
  const { camera, invalidate, size } = useThree()

  useEffect(() => {
    const [baseX, baseY, baseZ] = getSceneCameraPosition(view, size.width, size.height)
    const direction = new Vector3(baseX, baseY, baseZ).normalize()
    const position = distance
      ? direction.multiplyScalar(distance).add(new Vector3(...target))
      : new Vector3(baseX, baseY, baseZ)
    const lookTarget: CameraVector =
      view === 'inside' ? [0, -0.18, 0] : view === 'macro' ? [0, 0.72, 0] : target
    camera.up.set(...getSceneCameraUp(view))
    camera.position.copy(position)
    camera.lookAt(...lookTarget)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, distance, invalidate, size.height, size.width, target, view])

  return null
}

function RenderReadySignal({ onReady }: { onReady: () => void }) {
  const { invalidate } = useThree()
  const frameCount = useRef(0)
  const readyFrame = useRef<number | null>(null)
  const signalled = useRef(false)
  const onReadyRef = useRef(onReady)

  useEffect(() => {
    onReadyRef.current = onReady
  }, [onReady])

  useEffect(() => {
    invalidate()
    return () => {
      if (readyFrame.current !== null) window.cancelAnimationFrame(readyFrame.current)
    }
  }, [invalidate])

  useFrame(() => {
    if (signalled.current) return

    frameCount.current += 1
    if (frameCount.current < 4) {
      invalidate()
      return
    }

    signalled.current = true
    readyFrame.current = window.requestAnimationFrame(() => {
      readyFrame.current = null
      onReadyRef.current()
    })
  })

  return null
}

function MetalMaterial({
  finish = 'polished',
  flatShading = false,
  metal,
  roughness = 0.22,
  surfaceMaps,
  vertexColors = false,
}: {
  finish?: MetalFinishId
  flatShading?: boolean
  metal: RingConfig['metal']
  roughness?: number
  surfaceMaps?: MetalSurfaceMaps | null
  vertexColors?: boolean
}) {
  const isSterlingSilver = metal === 'sterling-silver'
  const finishPreset = metalFinishPresets[finish]
  const baseRoughness = isSterlingSilver
    ? Math.max(0.18, Math.min(0.27, roughness * 0.68))
    : Math.max(0.14, Math.min(0.24, roughness * 0.62))
  const calibratedRoughness = Math.min(0.54, baseRoughness * finishPreset.roughnessMultiplier)
  return (
    <meshPhysicalMaterial
      color={vertexColors ? '#ffffff' : metalColours[metal]}
      flatShading={flatShading}
      metalness={isSterlingSilver ? 0.96 : 0.98}
      roughness={calibratedRoughness}
      roughnessMap={surfaceMaps?.roughnessMap}
      bumpMap={surfaceMaps?.bumpMap}
      bumpScale={finishPreset.bumpScale * (isSterlingSilver ? 1.08 : 0.92)}
      clearcoat={finishPreset.clearcoat}
      clearcoatRoughness={finishPreset.clearcoatRoughness}
      envMapIntensity={isSterlingSilver ? 1.15 : 1.24}
      vertexColors={vertexColors}
    />
  )
}

function PatinaMaterial({
  metal,
  recessFinish = 'patina',
}: {
  metal: RingConfig['metal']
  recessFinish?: RecessFinishId
}) {
  if (recessFinish === 'bright') {
    return (
      <meshPhysicalMaterial
        color={metalColours[metal]}
        metalness={metal === 'sterling-silver' ? 0.95 : 0.97}
        roughness={0.22}
        clearcoat={0.2}
        clearcoatRoughness={0.14}
        envMapIntensity={1.45}
      />
    )
  }
  const shadowColour =
    metal === 'sterling-silver'
      ? '#161815'
      : metal === '9ct-gold' || metal === '14k-gold' || metal === '18k-gold'
        ? '#583b18'
        : metal === 'rose-gold'
          ? '#5e3c34'
          : '#434646'
  return <meshStandardMaterial color={shadowColour} metalness={0.48} roughness={0.82} />
}

function SolderGrainMaterial({
  faceted,
  organic,
  metal,
  roughness,
  tone,
}: {
  faceted: boolean
  organic: boolean
  metal: RingConfig['metal']
  roughness: number
  tone: number
}) {
  const solderColour: Record<RingConfig['metal'], string> = {
    'sterling-silver': '#dcdee1',
    '9ct-gold': '#d5c9ac',
    '14k-gold': '#d7c292',
    '18k-gold': '#dcbe78',
    'white-gold': '#dbd8d0',
    'rose-gold': '#d3afa1',
    platinum: '#cdd1d6',
  }
  const organicSolderColour: Record<RingConfig['metal'], string> = {
    'sterling-silver': '#d6d8db',
    '9ct-gold': '#cfc3a6',
    '14k-gold': '#d1bc8c',
    '18k-gold': '#d6b872',
    'white-gold': '#d5d2ca',
    'rose-gold': '#cca89a',
    platinum: '#c7cbd1',
  }
  const facetedSolderColour: Record<RingConfig['metal'], string> = {
    'sterling-silver': '#d9dbde',
    '9ct-gold': '#d2c6a9',
    '14k-gold': '#d4bf8f',
    '18k-gold': '#d9bb75',
    'white-gold': '#d8d5cd',
    'rose-gold': '#d0ac9e',
    platinum: '#cacfd4',
  }

  const colour = new Color(
    (faceted ? facetedSolderColour : organic ? organicSolderColour : solderColour)[metal]
  ).multiplyScalar(tone)

  return (
    <meshPhysicalMaterial
      color={colour}
      metalness={0.96}
      roughness={
        faceted
          ? Math.max(0.21, Math.min(0.29, roughness * 0.4))
          : organic
            ? Math.max(0.2, Math.min(0.28, roughness * 0.38))
            : Math.max(0.18, Math.min(0.26, roughness * 0.36))
      }
      clearcoat={0.18}
      clearcoatRoughness={0.16}
      envMapIntensity={faceted ? 1.22 : organic ? 1.2 : 1.26}
    />
  )
}

function SolderSupportMaterial({
  metal,
  recessFinish = 'patina',
}: {
  metal: RingConfig['metal']
  recessFinish?: RecessFinishId
}) {
  if (recessFinish === 'bright') {
    return (
      <meshPhysicalMaterial
        color={metalColours[metal]}
        metalness={0.94}
        roughness={0.28}
        clearcoat={0.14}
        envMapIntensity={1.38}
      />
    )
  }
  const colour =
    metal === 'sterling-silver'
      ? '#1a1b18'
      : metal === '9ct-gold' || metal === '14k-gold' || metal === '18k-gold'
        ? '#5a3f1a'
        : metal === 'rose-gold'
          ? '#5d3d35'
          : '#434543'

  return <meshStandardMaterial color={colour} metalness={0.55} roughness={0.82} />
}

function SolderBridgeMaterial({ metal }: { metal: RingConfig['metal'] }) {
  const colour =
    metal === 'sterling-silver'
      ? '#5b5d57'
      : metal === '9ct-gold' || metal === '14k-gold' || metal === '18k-gold'
        ? '#8c6931'
        : metal === 'rose-gold'
          ? '#875c52'
          : '#7b7c78'

  return <meshStandardMaterial color={colour} metalness={0.82} roughness={0.52} />
}

function FacetedOrganicSolderGeometry({ radius, seed }: { radius: number; seed: number }) {
  const geometry = useMemo(() => {
    const nextGeometry = new SphereGeometry(radius, 24, 16)
    const positions = nextGeometry.getAttribute('position')
    const point = new Vector3()

    for (let index = 0; index < positions.count; index += 1) {
      point.fromBufferAttribute(positions, index)
      const length = point.length() || 1
      const normalizedX = point.x / length
      const normalizedY = point.y / length
      const variation =
        1 +
        Math.sin(normalizedX * 4.8 + normalizedY * 2.4 + seed * 0.61) * 0.045 +
        Math.cos(normalizedY * 5.6 - normalizedX * 1.9 - seed * 0.29) * 0.024
      positions.setXYZ(
        index,
        point.x * variation * (1 + Math.sin(seed * 0.73) * 0.03),
        point.y * variation * (1 + Math.cos(seed * 0.91) * 0.03),
        point.z * (0.96 + Math.sin(seed * 0.47) * 0.025)
      )
    }

    positions.needsUpdate = true
    nextGeometry.computeVertexNormals()
    nextGeometry.computeBoundingSphere()
    return nextGeometry
  }, [radius, seed])

  useEffect(() => () => geometry.dispose(), [geometry])
  return <primitive attach="geometry" object={geometry} />
}

function RoundedSolderGeometry({ radius, seed }: { radius: number; seed: number }) {
  const geometry = useMemo(() => {
    const nextGeometry = new SphereGeometry(radius, 24, 16)
    const positions = nextGeometry.getAttribute('position')
    const point = new Vector3()

    for (let index = 0; index < positions.count; index += 1) {
      point.fromBufferAttribute(positions, index)
      const length = point.length() || 1
      const deformation =
        1 +
        Math.sin((point.x / length) * 7.2 + seed * 0.61) * 0.018 +
        Math.sin((point.y / length) * 6.4 - seed * 0.37) * 0.012
      point.multiplyScalar(deformation)
      positions.setXYZ(index, point.x, point.y, point.z)
    }

    positions.needsUpdate = true
    nextGeometry.computeVertexNormals()
    nextGeometry.computeBoundingSphere()
    return nextGeometry
  }, [radius, seed])

  useEffect(() => () => geometry.dispose(), [geometry])
  return <primitive attach="geometry" object={geometry} />
}

function OrganicSolderGeometry({ radius, seed }: { radius: number; seed: number }) {
  const geometry = useMemo(() => {
    const nextGeometry = new SphereGeometry(radius, 24, 16)
    const positions = nextGeometry.getAttribute('position')
    const point = new Vector3()

    for (let index = 0; index < positions.count; index += 1) {
      point.fromBufferAttribute(positions, index)
      const length = point.length() || 1
      const normalizedX = point.x / length
      const normalizedY = point.y / length
      const radialVariation =
        1 +
        Math.sin(normalizedX * 5.8 + normalizedY * 2.8 + seed * 0.61) * 0.055 +
        Math.cos(normalizedY * 6.9 - normalizedX * 2.1 - seed * 0.37) * 0.032
      const widthBias = 1 + Math.sin(seed * 1.13) * 0.035
      const heightBias = 1 + Math.cos(seed * 0.91) * 0.035
      positions.setXYZ(
        index,
        point.x * radialVariation * widthBias,
        point.y * radialVariation * heightBias,
        point.z * (0.9 + Math.sin(seed * 0.47) * 0.035)
      )
    }

    positions.needsUpdate = true
    nextGeometry.computeVertexNormals()
    nextGeometry.computeBoundingSphere()
    return nextGeometry
  }, [radius, seed])

  useEffect(() => () => geometry.dispose(), [geometry])
  return <primitive attach="geometry" object={geometry} />
}

function createOpalTexture(stone: RingConfig['stone'], selectedOpal?: BuilderOpal) {
  return createRealisticOpalCanvasTexture(stone, selectedOpal)
}

function createCabochonGeometry(
  shape: RingConfig['shape'],
  width: number,
  height: number,
  depthMm?: number,
  style?: RingConfig['style'],
  contour?: BuilderStoneContourV1
): BufferGeometry {
  const geometry = new BufferGeometry()
  const radialSegments = 18
  const angularSegments = contour?.radii.length ?? 72
  const { baseZ, domeHeight, girdleZ } = getCabochonDepthProfile(width, height, depthMm, style)
  const positions: number[] = [0, 0, girdleZ + domeHeight]
  const uvs: number[] = [0.5, 0.5]
  const indices: number[] = []

  for (let ring = 1; ring <= radialSegments; ring += 1) {
    const radius = ring / radialSegments
    const z = girdleZ + domeHeight * Math.pow(Math.max(0, 1 - radius * radius), 0.72)

    for (let segment = 0; segment < angularSegments; segment += 1) {
      const angle = (segment / angularSegments) * Math.PI * 2
      const [x, y] = outlinePoint(shape, angle, width, height, 0, contour)
      positions.push(x * radius, y * radius, z)
      uvs.push(0.5 + (x / width) * radius * 0.5, 0.5 + (y / height) * radius * 0.5)
    }
  }

  for (let segment = 0; segment < angularSegments; segment += 1) {
    const next = (segment + 1) % angularSegments
    indices.push(0, 1 + segment, 1 + next)
  }

  for (let ring = 1; ring < radialSegments; ring += 1) {
    const innerStart = 1 + (ring - 1) * angularSegments
    const outerStart = innerStart + angularSegments
    for (let segment = 0; segment < angularSegments; segment += 1) {
      const next = (segment + 1) % angularSegments
      indices.push(
        innerStart + segment,
        outerStart + segment,
        outerStart + next,
        innerStart + segment,
        outerStart + next,
        innerStart + next
      )
    }
  }

  const domeIndexCount = indices.length

  const topRimStart = 1 + (radialSegments - 1) * angularSegments
  const bottomRimStart = positions.length / 3
  for (let segment = 0; segment < angularSegments; segment += 1) {
    const angle = (segment / angularSegments) * Math.PI * 2
    const [x, y] = outlinePoint(shape, angle, width, height, 0, contour)
    positions.push(x, y, baseZ)
    uvs.push(0.5 + (x / width) * 0.5, 0.5 + (y / height) * 0.5)
  }

  for (let segment = 0; segment < angularSegments; segment += 1) {
    const next = (segment + 1) % angularSegments
    indices.push(
      topRimStart + segment,
      bottomRimStart + segment,
      bottomRimStart + next,
      topRimStart + segment,
      bottomRimStart + next,
      topRimStart + next
    )
  }

  const bottomCentre = positions.length / 3
  positions.push(0, 0, baseZ)
  uvs.push(0.5, 0.5)
  for (let segment = 0; segment < angularSegments; segment += 1) {
    const next = (segment + 1) % angularSegments
    indices.push(bottomCentre, bottomRimStart + next, bottomRimStart + segment)
  }

  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.addGroup(0, domeIndexCount, 0)
  geometry.addGroup(domeIndexCount, indices.length - domeIndexCount, 1)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

const photoGlossVertexShader = /* glsl */ `
  varying vec3 vViewDirection;
  varying vec3 vViewNormal;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 shellPosition = position + normal * 0.0018;
    vec4 viewPosition = modelViewMatrix * vec4(shellPosition, 1.0);
    vViewDirection = normalize(-viewPosition.xyz);
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewPosition;
  }
`

const photoGlossFragmentShader = /* glsl */ `
  uniform vec3 uFlashPrimary;
  uniform vec3 uFlashSecondary;
  uniform vec3 uLightDirection;
  uniform float uSweepStrength;
  varying vec3 vViewDirection;
  varying vec3 vViewNormal;
  varying vec2 vUv;

  void main() {
    vec3 normal = normalize(vViewNormal);
    vec3 viewDirection = normalize(vViewDirection);
    float ndotv = max(dot(normal, viewDirection), 0.0);

    vec3 galleryLight = normalize(uLightDirection);
    vec3 halfDirection = normalize(galleryLight + viewDirection);
    float crispWindow = pow(max(dot(normal, halfDirection), 0.0), 92.0);
    float softWindow = pow(max(dot(normal, halfDirection), 0.0), 22.0);

    vec3 rimLight = normalize(vec3(-uLightDirection.x * 0.9, -0.35, 0.78));
    vec3 rimHalf = normalize(rimLight + viewDirection);
    float rimGlint = pow(max(dot(normal, rimHalf), 0.0), 48.0);

    float fresnel = pow(1.0 - ndotv, 3.0);
    float phase = sin((vUv.x * 5.2 + vUv.y * 4.1) + dot(normal + galleryLight * 0.35, vec3(2.8, 3.4, 1.9)));
    vec3 flashTint = mix(uFlashPrimary, uFlashSecondary, phase * 0.5 + 0.5);

    // Subtle neutral dome catchlight at rest; optical colour sweep activates only when dragging light angle
    float sweepWave = sin((vUv.x * 7.5 - vUv.y * 5.2) + galleryLight.x * 6.4);
    float rollingFire = smoothstep(0.38, 0.96, sweepWave) * (0.24 + 0.76 * softWindow) * uSweepStrength;
    vec3 fireColour = mix(uFlashSecondary, uFlashPrimary, smoothstep(-0.6, 0.6, sin(vUv.y * 8.0 + galleryLight.x * 4.2)));

    vec3 highlightColour =
      vec3(0.995, 0.995, 0.992) * (crispWindow * 0.2 + softWindow * 0.032 + rimGlint * 0.038 + fresnel * 0.04) +
      flashTint * (fresnel * 0.04 * uSweepStrength) +
      fireColour * (rollingFire * 0.16);
    float alpha = min(
      0.34,
      crispWindow * 0.2 + softWindow * 0.032 + rimGlint * 0.038 + fresnel * 0.04 + rollingFire * 0.14
    );
    gl_FragColor = vec4(highlightColour, alpha);
  }
`

const cabochonSeatShadowVertexShader = /* glsl */ `
  varying vec2 vCenteredUv;

  void main() {
    vCenteredUv = (uv - vec2(0.5)) * 2.0;
    vec3 shellPosition = position + normal * 0.001;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(shellPosition, 1.0);
  }
`

const cabochonSeatShadowFragmentShader = /* glsl */ `
  varying vec2 vCenteredUv;

  void main() {
    float radial = length(vCenteredUv);
    float contactShadow = smoothstep(0.76, 1.0, radial) * 0.28;
    gl_FragColor = vec4(0.05, 0.06, 0.07, contactShadow);
  }
`

function ProductPhotoGloss({
  flashColours,
  geometry,
  lightAngle = 0,
}: {
  flashColours: readonly string[]
  geometry: BufferGeometry
  lightAngle?: number
}) {
  const radians = (lightAngle * Math.PI) / 180
  const uniforms = useMemo(
    () => ({
      uFlashPrimary: { value: new Color(flashColours[0] ?? '#2fd7e5') },
      uFlashSecondary: { value: new Color(flashColours[1] ?? flashColours[0] ?? '#55ef9a') },
      uLightDirection: { value: new Vector3(-0.34, 0.64, 0.69) },
      uSweepStrength: { value: 0 },
    }),
    [flashColours]
  )

  useLayoutEffect(() => {
    const x = -0.34 * Math.cos(radians) + 0.62 * Math.sin(radians)
    const y = 0.64 * Math.cos(radians * 0.45)
    const z = 0.69
    uniforms.uLightDirection.value.set(x, y, z).normalize()
    uniforms.uSweepStrength.value = Math.min(1, Math.abs(lightAngle) / 40)
  }, [lightAngle, radians, uniforms])

  return (
    <group>
      <mesh geometry={geometry} renderOrder={2}>
        <shaderMaterial
          attach="material-0"
          blending={NormalBlending}
          depthWrite={false}
          fragmentShader={cabochonSeatShadowFragmentShader}
          transparent
          vertexShader={cabochonSeatShadowVertexShader}
        />
        <meshBasicMaterial attach="material-1" depthWrite={false} visible={false} />
      </mesh>
      <mesh geometry={geometry} renderOrder={3}>
        <shaderMaterial
          attach="material-0"
          blending={AdditiveBlending}
          depthWrite={false}
          fragmentShader={photoGlossFragmentShader}
          toneMapped={false}
          transparent
          uniforms={uniforms}
          vertexShader={photoGlossVertexShader}
        />
        <meshBasicMaterial attach="material-1" depthWrite={false} visible={false} />
      </mesh>
    </group>
  )
}

interface LoadedOpalPhoto {
  source: ReturnType<typeof getBuilderOpalPhotoSource>
  texture: Texture
}

function useResilientOpalPhoto(selectedOpal?: BuilderOpal): LoadedOpalPhoto | undefined {
  const preferredSource = useMemo(
    () => (selectedOpal ? getBuilderOpalPhotoSource(selectedOpal) : undefined),
    [selectedOpal]
  )
  const fallbackSource = useMemo(
    () =>
      selectedOpal
        ? {
            crop: selectedOpal.visual.textureCrop,
            kind: 'listing-photo' as const,
            url: selectedOpal.imageUrl,
          }
        : undefined,
    [selectedOpal]
  )
  const [loaded, setLoaded] = useState<LoadedOpalPhoto>()

  useEffect(() => {
    setLoaded(undefined)
    if (!preferredSource) return

    let cancelled = false
    let retainedTexture: Texture | undefined
    const loader = new TextureLoader()
    loader.setCrossOrigin('anonymous')
    const load = (source: NonNullable<typeof preferredSource>, allowFallback: boolean) => {
      loader.load(
        source.url,
        (nextTexture) => {
          if (cancelled) {
            nextTexture.dispose()
            return
          }
          retainedTexture = nextTexture
          setLoaded({ source, texture: nextTexture })
        },
        undefined,
        () => {
          if (!cancelled && allowFallback && source.kind === 'canonical-face' && fallbackSource) {
            load(fallbackSource, false)
          }
        }
      )
    }

    load(preferredSource, true)
    return () => {
      cancelled = true
      retainedTexture?.dispose()
    }
  }, [fallbackSource, preferredSource])

  return loaded
}

function OpalCabochon({
  config,
  dimensions,
  lightAngle = 0,
  selectedOpal,
}: {
  config: RingConfig
  dimensions: StoneDimensions
  lightAngle?: number
  selectedOpal?: BuilderOpal
}) {
  const [width, height] = dimensions
  const stoneAspect = getRenderedStoneAspect(config, selectedOpal)
  const texture = useMemo(
    () => createOpalTexture(config.stone, selectedOpal),
    [config.stone, selectedOpal]
  )
  const geometry = useMemo(
    () =>
      createCabochonGeometry(
        config.shape,
        width,
        height,
        getRenderableOpalDepthMm(selectedOpal),
        config.style,
        selectedOpal?.visual.contour
      ),
    [config.shape, config.style, height, selectedOpal, width]
  )
  const palette = opalPalettes[config.stone]
  const loadedPhoto = useResilientOpalPhoto(selectedOpal)
  const selectedPhotoSource = loadedPhoto?.source
  // Catalogue growth must not make the WebGL scene download every product
  // image. Only the selected listing or its canonical reviewed face can load.
  const sourcePhoto = loadedPhoto?.texture
  const photoTexture = useMemo(() => {
    if (!sourcePhoto) return undefined
    const nextTexture = sourcePhoto.clone()
    nextTexture.colorSpace = SRGBColorSpace
    nextTexture.wrapS = ClampToEdgeWrapping
    nextTexture.wrapT = ClampToEdgeWrapping
    // These reviewed photographs contain very small flashes of colour. Sampling
    // generated whole-image mipmaps softens those flashes toward the pale body
    // colour before the crop reaches the stone. Direct bilinear sampling keeps
    // the catalogue pixels intact without introducing nearest-neighbour noise.
    nextTexture.generateMipmaps = false
    nextTexture.minFilter = LinearFilter
    nextTexture.magFilter = LinearFilter
    nextTexture.matrixAutoUpdate = false
    nextTexture.needsUpdate = true
    return nextTexture
  }, [sourcePhoto])

  const selectedPhotoCrop = selectedPhotoSource?.crop
  const customerPhotoRotation = useMemo(
    () =>
      selectedPhotoCrop
        ? constrainPhotoPlacementRotation(
            stoneAspect,
            selectedPhotoCrop.zoom,
            config.opalScale,
            config.opalRotation,
            selectedPhotoCrop.rotation ?? 0
          )
        : 0,
    [config.opalRotation, config.opalScale, selectedPhotoCrop, stoneAspect]
  )

  useLayoutEffect(() => {
    if (!photoTexture || !sourcePhoto || !selectedPhotoSource) return
    const crop = selectedPhotoCrop
    if (crop) {
      const rotation = (crop.rotation ?? 0) + customerPhotoRotation
      const image = sourcePhoto.image as { width?: number; height?: number } | undefined
      const samplingSize = getBuilderOpalPhotoSamplingDimensions(
        selectedPhotoSource,
        { height: image?.height ?? 1, width: image?.width ?? 1 },
        stoneAspect
      )
      const cropRect = computePlacedPhotoCrop(
        samplingSize.width,
        samplingSize.height,
        stoneAspect,
        crop,
        {
          opalPositionX: config.opalPositionX,
          opalPositionY: config.opalPositionY,
          opalRotation: config.opalRotation,
          opalScale: config.opalScale,
        }
      )
      const transform = computePhotoTextureTransform(cropRect, stoneAspect, rotation)
      const [m00, m01, m02, m10, m11, m12] = transform.matrix
      photoTexture.matrix.set(m00, m01, m02, m10, m11, m12, 0, 0, 1)
    } else {
      photoTexture.matrix.identity()
    }
  }, [
    config.opalPositionX,
    config.opalPositionY,
    config.opalRotation,
    config.opalScale,
    customerPhotoRotation,
    photoTexture,
    selectedPhotoCrop,
    selectedPhotoSource,
    sourcePhoto,
    stoneAspect,
  ])

  useEffect(() => () => texture.dispose(), [texture])
  useEffect(() => () => photoTexture?.dispose(), [photoTexture])
  useEffect(() => () => geometry.dispose(), [geometry])

  const usesProductPhoto = Boolean(selectedPhotoCrop && photoTexture)
  const flashColours = selectedOpal?.visual.flashColours ?? palette.flashes

  if (usesProductPhoto) {
    return (
      <group>
        <mesh castShadow geometry={geometry}>
          <meshPhysicalMaterial
            attach="material-0"
            map={photoTexture}
            color="#ffffff"
            clearcoat={0.94}
            clearcoatRoughness={0.075}
            envMapIntensity={0.1}
            ior={1.45}
            metalness={0}
            roughness={0.14}
            specularIntensity={0.28}
            toneMapped={false}
          />
          <meshPhysicalMaterial
            attach="material-1"
            color={selectedOpal?.visual.bodyColour ?? palette.body}
            clearcoat={0.35}
            clearcoatRoughness={0.16}
            envMapIntensity={0.42}
            metalness={0}
            roughness={0.26}
            specularIntensity={0.4}
          />
        </mesh>
        <ProductPhotoGloss
          flashColours={flashColours}
          geometry={geometry}
          lightAngle={lightAngle}
        />
      </group>
    )
  }

  return (
    <group>
      <mesh castShadow geometry={geometry}>
        <meshPhysicalMaterial
          attach="material-0"
          map={texture}
          color={palette.base}
          roughness={0.09}
          ior={1.45}
          specularIntensity={1}
          transmission={selectedOpal?.visual.transmission ?? 0.12}
          thickness={0.7}
          clearcoat={1}
          clearcoatRoughness={0.03}
          iridescence={1}
          iridescenceIOR={1.45}
          iridescenceThicknessRange={[180, 760]}
          envMapIntensity={1.65}
        />
        <meshPhysicalMaterial
          attach="material-1"
          map={texture}
          color={palette.body}
          roughness={0.22}
          metalness={0}
          clearcoat={0.75}
          clearcoatRoughness={0.07}
        />
      </mesh>
      <ProductPhotoGloss
        flashColours={flashColours}
        geometry={geometry}
        lightAngle={lightAngle}
      />
    </group>
  )
}

function SettlingOpalCabochon({
  animate,
  config,
  dimensions,
  lightAngle = 0,
  selectedOpal,
  settleStartOffset,
  transitionKey,
}: {
  animate: boolean
  config: RingConfig
  dimensions: StoneDimensions
  lightAngle?: number
  selectedOpal?: BuilderOpal
  settleStartOffset: number
  transitionKey: string
}) {
  const group = useRef<Group>(null)
  const elapsed = useRef(Number.POSITIVE_INFINITY)
  const previousTransitionKey = useRef(transitionKey)
  const { invalidate } = useThree()

  useLayoutEffect(() => {
    const shouldAnimate = animate && previousTransitionKey.current !== transitionKey
    previousTransitionKey.current = transitionKey
    elapsed.current = shouldAnimate ? 0 : Number.POSITIVE_INFINITY
    const transform = getOpalSettleTransform(0, settleStartOffset, !shouldAnimate)
    group.current?.position.set(0, 0, transform.offsetZ)
    if (shouldAnimate) invalidate()
  }, [animate, invalidate, settleStartOffset, transitionKey])

  useFrame((_, delta) => {
    if (!group.current || !Number.isFinite(elapsed.current)) return

    elapsed.current += Math.min(delta, 0.05)
    const transform = getOpalSettleTransform(elapsed.current, settleStartOffset)
    group.current.position.z = transform.offsetZ

    if (transform.settled) elapsed.current = Number.POSITIVE_INFINITY
    else invalidate()
  })

  return (
    <group ref={group}>
      <OpalCabochon
        config={config}
        dimensions={dimensions}
        lightAngle={lightAngle}
        selectedOpal={selectedOpal}
      />
    </group>
  )
}

function createBezelWallGeometry(
  style: RingConfig['style'],
  shape: RingConfig['shape'],
  width: number,
  height: number,
  offset: number,
  thickness: number,
  bottomZ: number,
  topZ: number,
  contour?: BuilderStoneContourV1,
  lipContactProfile?: CabochonDepthProfile
): BufferGeometry {
  const geometry = new BufferGeometry()
  const segments = 96
  const positions: number[] = []
  const indices: number[] = []

  for (let segment = 0; segment < segments; segment += 1) {
    const angle = (segment / segments) * Math.PI * 2
    const { inner, outer } = getBezelWallContourPoints(
      style,
      shape,
      angle,
      width,
      height,
      offset,
      thickness,
      contour
    )
    const [outerX, outerY] = outer
    const [innerX, innerY] = inner
    const innerBottomZ = lipContactProfile
      ? getBezelLipContactZ(shape, angle, width, height, inner, lipContactProfile, contour)
      : bottomZ
    positions.push(
      outerX,
      outerY,
      bottomZ,
      outerX,
      outerY,
      topZ,
      innerX,
      innerY,
      innerBottomZ,
      innerX,
      innerY,
      topZ
    )
  }
  for (let segment = 0; segment < segments; segment += 1) {
    const next = (segment + 1) % segments
    const outerBottom = segment * 4
    const outerTop = outerBottom + 1
    const innerBottom = outerBottom + 2
    const innerTop = outerBottom + 3
    const nextOuterBottom = next * 4
    const nextOuterTop = nextOuterBottom + 1
    const nextInnerBottom = nextOuterBottom + 2
    const nextInnerTop = nextOuterBottom + 3
    indices.push(
      outerBottom,
      nextOuterBottom,
      nextOuterTop,
      outerBottom,
      nextOuterTop,
      outerTop,
      innerBottom,
      innerTop,
      nextInnerTop,
      innerBottom,
      nextInnerTop,
      nextInnerBottom,
      outerTop,
      nextOuterTop,
      nextInnerTop,
      outerTop,
      nextInnerTop,
      innerTop,
      outerBottom,
      innerBottom,
      nextInnerBottom,
      outerBottom,
      nextInnerBottom,
      nextOuterBottom
    )
  }

  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const surface = ringStyleGeometryProfiles[style]
  applyForgedNormalVariation(
    geometry,
    surface.surfaceNormalVariation * 0.62,
    surface.surfaceSeed + 7
  )
  return geometry
}

function createProfiledBezelLipGeometry(
  style: RingConfig['style'],
  shape: RingConfig['shape'],
  width: number,
  height: number,
  innerOffset: number,
  outerOffset: number,
  topZ: number,
  depthProfile: CabochonDepthProfile,
  profile: readonly BezelLipProfileKnot[],
  contour?: BuilderStoneContourV1
): BufferGeometry {
  const geometry = new BufferGeometry()
  const segments = 96
  const positions: number[] = []
  const metalIndices: number[] = []
  const patinaIndices: number[] = []

  for (let segment = 0; segment < segments; segment += 1) {
    const angle = (segment / segments) * Math.PI * 2
    const rings = getProfiledBezelLipRings({
      angle,
      contour,
      depthProfile,
      height,
      innerOffset,
      outerOffset,
      profile,
      shape,
      style,
      topZ,
      width,
    })
    rings.forEach(({ point, z }) => positions.push(point[0], point[1], z))
  }

  for (let segment = 0; segment < segments; segment += 1) {
    const next = (segment + 1) % segments
    for (let ring = 0; ring < profile.length - 1; ring += 1) {
      const currentInner = segment * profile.length + ring
      const currentOuter = currentInner + 1
      const nextInner = next * profile.length + ring
      const nextOuter = nextInner + 1
      const target = profile[ring + 1]?.finish === 'patina' ? patinaIndices : metalIndices
      target.push(currentInner, nextInner, nextOuter, currentInner, nextOuter, currentOuter)
    }
  }

  const indices = [...metalIndices, ...patinaIndices]
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.addGroup(0, metalIndices.length, 0)
  geometry.addGroup(metalIndices.length, patinaIndices.length, 1)
  geometry.computeVertexNormals()
  const surface = ringStyleGeometryProfiles[style]
  applyForgedNormalVariation(
    geometry,
    surface.surfaceNormalVariation * 0.42,
    surface.surfaceSeed + 13
  )
  geometry.computeBoundingSphere()
  return geometry
}

function createHaloSupportMeshGeometry(
  contour: readonly HaloSupportContourPoint[],
  bottomZ: number,
  topZ: number,
  style: RingConfig['style']
): BufferGeometry {
  const geometry = new BufferGeometry()
  const positions: number[] = []
  const indices: number[] = []

  contour.forEach(({ inner, outer }) => {
    positions.push(
      outer[0],
      outer[1],
      bottomZ,
      outer[0],
      outer[1],
      topZ,
      inner[0],
      inner[1],
      bottomZ,
      inner[0],
      inner[1],
      topZ
    )
  })

  contour.forEach((_, index) => {
    const next = (index + 1) % contour.length
    const outerBottom = index * 4
    const outerTop = outerBottom + 1
    const innerBottom = outerBottom + 2
    const innerTop = outerBottom + 3
    const nextOuterBottom = next * 4
    const nextOuterTop = nextOuterBottom + 1
    const nextInnerBottom = nextOuterBottom + 2
    const nextInnerTop = nextOuterBottom + 3
    indices.push(
      outerTop,
      nextOuterTop,
      nextInnerTop,
      outerTop,
      nextInnerTop,
      innerTop,
      outerBottom,
      nextOuterBottom,
      nextOuterTop,
      outerBottom,
      nextOuterTop,
      outerTop,
      innerBottom,
      innerTop,
      nextInnerTop,
      innerBottom,
      nextInnerTop,
      nextInnerBottom
    )
  })

  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const surface = ringStyleGeometryProfiles[style]
  applyForgedNormalVariation(geometry, surface.surfaceNormalVariation, surface.surfaceSeed + 31)
  geometry.computeBoundingSphere()
  return geometry
}

function createSettingBaseGeometry(
  style: RingConfig['style'],
  shape: RingConfig['shape'],
  width: number,
  height: number,
  bottomOffset: number,
  topOffset: number,
  bottomZ: number,
  topZ: number,
  contour?: BuilderStoneContourV1
): BufferGeometry {
  const geometry = new BufferGeometry()
  const segments = 96
  const positions: number[] = [0, 0, bottomZ, 0, 0, topZ]
  const indices: number[] = []

  for (let segment = 0; segment < segments; segment += 1) {
    const angle = (segment / segments) * Math.PI * 2
    const [bottomX, bottomY] = soldStyleOutlinePoint(
      style,
      shape,
      angle,
      width,
      height,
      bottomOffset,
      contour
    )
    const [topX, topY] = soldStyleOutlinePoint(
      style,
      shape,
      angle,
      width,
      height,
      topOffset,
      contour
    )
    positions.push(bottomX, bottomY, bottomZ, topX, topY, topZ)
  }

  for (let segment = 0; segment < segments; segment += 1) {
    const next = (segment + 1) % segments
    const bottom = 2 + segment * 2
    const top = bottom + 1
    const nextBottom = 2 + next * 2
    const nextTop = nextBottom + 1
    indices.push(
      0,
      nextBottom,
      bottom,
      1,
      top,
      nextTop,
      bottom,
      nextBottom,
      nextTop,
      bottom,
      nextTop,
      top
    )
  }

  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const surface = ringStyleGeometryProfiles[style]
  applyForgedNormalVariation(
    geometry,
    surface.surfaceNormalVariation * 0.72,
    surface.surfaceSeed + 23
  )
  geometry.computeBoundingSphere()
  return geometry
}

function SettingBase({
  config,
  dimensions,
  bottomOffset,
  bottomZ,
  metalFinish = 'polished',
  topOffset,
  topZ,
  contour,
}: {
  config: RingConfig
  dimensions: StoneDimensions
  bottomOffset: number
  bottomZ: number
  metalFinish?: MetalFinishId
  topOffset: number
  topZ: number
  contour?: BuilderStoneContourV1
}) {
  const [width, height] = dimensions
  const geometry = useMemo(
    () =>
      createSettingBaseGeometry(
        config.style,
        config.shape,
        width,
        height,
        bottomOffset,
        topOffset,
        bottomZ,
        topZ,
        contour
      ),
    [bottomOffset, bottomZ, config.shape, config.style, contour, height, topOffset, topZ, width]
  )
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh castShadow geometry={geometry}>
      <MetalMaterial finish={metalFinish} metal={config.metal} roughness={0.34} />
    </mesh>
  )
}

function BezelWall({
  config,
  dimensions,
  bottomZ,
  finish = 'metal',
  metalFinish = 'polished',
  offset,
  recessFinish = 'patina',
  thickness,
  topZ,
  contour,
  lipContactProfile,
}: {
  config: RingConfig
  dimensions: StoneDimensions
  bottomZ: number
  finish?: 'metal' | 'patina'
  metalFinish?: MetalFinishId
  offset: number
  recessFinish?: RecessFinishId
  thickness: number
  topZ: number
  contour?: BuilderStoneContourV1
  lipContactProfile?: CabochonDepthProfile
}) {
  const [width, height] = dimensions
  const geometry = useMemo(
    () =>
      createBezelWallGeometry(
        config.style,
        config.shape,
        width,
        height,
        offset,
        thickness,
        bottomZ,
        topZ,
        contour,
        lipContactProfile
      ),
    [
      bottomZ,
      config.shape,
      config.style,
      contour,
      height,
      lipContactProfile,
      offset,
      thickness,
      topZ,
      width,
    ]
  )
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh castShadow geometry={geometry}>
      {finish === 'patina' ? (
        <PatinaMaterial metal={config.metal} recessFinish={recessFinish} />
      ) : (
        <MetalMaterial finish={metalFinish} metal={config.metal} roughness={0.3} />
      )}
    </mesh>
  )
}

function ProfiledBezelLip({
  config,
  contour,
  depthProfile,
  dimensions,
  innerOffset,
  metalFinish = 'polished',
  outerOffset,
  recessFinish = 'patina',
  topZ,
}: {
  config: RingConfig
  contour?: BuilderStoneContourV1
  depthProfile: CabochonDepthProfile
  dimensions: StoneDimensions
  innerOffset: number
  metalFinish?: MetalFinishId
  outerOffset: number
  recessFinish?: RecessFinishId
  topZ: number
}) {
  const [width, height] = dimensions
  const profile = ringStyleGeometryProfiles[config.style]
  const finishPreset = metalFinishPresets[metalFinish]
  const usesOxidizedSilverRail =
    config.metal === 'sterling-silver' && (config.style === 'gemini' || config.style === 'coral')
  const geometry = useMemo(
    () =>
      createProfiledBezelLipGeometry(
        config.style,
        config.shape,
        width,
        height,
        innerOffset,
        outerOffset,
        topZ,
        depthProfile,
        profile.bezelLipProfile,
        contour
      ),
    [
      config.shape,
      config.style,
      contour,
      depthProfile,
      height,
      innerOffset,
      outerOffset,
      profile.bezelLipProfile,
      topZ,
      width,
    ]
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  const baseLipRoughness = usesOxidizedSilverRail
    ? 0.2
    : config.metal === 'sterling-silver'
      ? 0.2
      : 0.17

  return (
    <mesh castShadow geometry={geometry}>
      <meshPhysicalMaterial
        attach="material-0"
        color={usesOxidizedSilverRail ? '#ece9e1' : metalColours[config.metal]}
        metalness={usesOxidizedSilverRail ? 0.96 : 0.98}
        roughness={Math.min(0.48, baseLipRoughness * finishPreset.roughnessMultiplier)}
        clearcoat={finishPreset.clearcoat}
        clearcoatRoughness={finishPreset.clearcoatRoughness}
        envMapIntensity={usesOxidizedSilverRail ? 1.52 : 1.6}
      />
      <meshStandardMaterial
        attach="material-1"
        color={
          recessFinish === 'bright'
            ? metalColours[config.metal]
            : config.metal === 'sterling-silver'
              ? '#0e100d'
              : '#4a2f12'
        }
        metalness={recessFinish === 'bright' ? 0.94 : 0.48}
        roughness={recessFinish === 'bright' ? 0.24 : 0.86}
      />
    </mesh>
  )
}

function HaloSupport({
  bottomZ,
  config,
  contour,
  recessFinish = 'patina',
  topZ,
}: {
  bottomZ: number
  config: RingConfig
  contour: readonly HaloSupportContourPoint[]
  recessFinish?: RecessFinishId
  topZ: number
}) {
  const geometry = useMemo(
    () => createHaloSupportMeshGeometry(contour, bottomZ, topZ, config.style),
    [bottomZ, config.style, contour, topZ]
  )
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh castShadow geometry={geometry}>
      <SolderSupportMaterial metal={config.metal} recessFinish={recessFinish} />
    </mesh>
  )
}

function createSolderBridgeGeometry(
  beads: readonly HandmadeBeadPoint[],
  radius: number,
  z: number
): BufferGeometry {
  const geometry = new BufferGeometry()
  const positions: number[] = []
  const indices: number[] = []
  const radialSegments = 10

  beads.forEach((start, bridgeIndex) => {
    const end = beads[(bridgeIndex + 1) % beads.length]
    if (!end) return
    const dx = end.x - start.x
    const dy = end.y - start.y
    const length = Math.hypot(dx, dy)
    if (length <= 0) return
    const normalX = -dy / length
    const normalY = dx / length
    const vertexStart = positions.length / 3

    for (const point of [start, end]) {
      for (let segment = 0; segment < radialSegments; segment += 1) {
        const angle = (segment / radialSegments) * Math.PI * 2
        const across = Math.cos(angle) * radius
        positions.push(
          point.x + normalX * across,
          point.y + normalY * across,
          z + Math.sin(angle) * radius * 0.4
        )
      }
    }

    for (let segment = 0; segment < radialSegments; segment += 1) {
      const next = (segment + 1) % radialSegments
      const startCurrent = vertexStart + segment
      const startNext = vertexStart + next
      const endCurrent = vertexStart + radialSegments + segment
      const endNext = vertexStart + radialSegments + next
      indices.push(startCurrent, endCurrent, endNext, startCurrent, endNext, startNext)
    }
  })

  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

function SolderBridges({
  beads,
  metal,
  radius,
  z,
}: {
  beads: readonly HandmadeBeadPoint[]
  metal: RingConfig['metal']
  radius: number
  z: number
}) {
  const geometry = useMemo(() => createSolderBridgeGeometry(beads, radius, z), [beads, radius, z])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh castShadow geometry={geometry}>
      <SolderBridgeMaterial metal={metal} />
    </mesh>
  )
}

const clawCounts: Partial<Record<RingConfig['setting'], number>> = {
  'claw-4': 4,
  'claw-6': 6,
  'claw-8': 8,
}

function ClawProngs({
  bottomZ,
  config,
  contour,
  count,
  dimensions,
  girdleZ,
  metalFinish = 'polished',
}: {
  bottomZ: number
  config: RingConfig
  contour?: BuilderStoneContourV1
  count: number
  dimensions: StoneDimensions
  girdleZ: number
  metalFinish?: MetalFinishId
}) {
  const [width, height] = dimensions
  const prongRadius = 0.022 + Math.min(width, height) * 0.02
  const geometries = useMemo(() => {
    const phase = count === 6 ? Math.PI / 2 : Math.PI / count
    return evenlySpacedOutlinePoints(
      config.shape,
      width,
      height,
      0,
      count,
      phase,
      undefined,
      contour
    ).map(({ key, x, y }) => {
      const length = Math.hypot(x, y) || 1
      const nx = x / length
      const ny = y / length
      const at = (offset: number, z: number) => new Vector3(x + nx * offset, y + ny * offset, z)
      const curve = new CatmullRomCurve3([
        at(prongRadius * 0.6, bottomZ),
        at(prongRadius * 1.1, girdleZ - 0.02),
        at(prongRadius * 0.9, girdleZ + 0.035),
        at(-prongRadius * 0.9, girdleZ + 0.05),
      ])
      return {
        key,
        tube: new TubeGeometry(curve, 24, prongRadius, 12, false),
        tip: curve.getPoint(1),
      }
    })
  }, [bottomZ, config.shape, contour, count, girdleZ, height, prongRadius, width])
  useEffect(() => () => geometries.forEach(({ tube }) => tube.dispose()), [geometries])

  return (
    <>
      {geometries.map(({ key, tube, tip }) => (
        <group key={key}>
          <mesh castShadow geometry={tube}>
            <MetalMaterial finish={metalFinish} metal={config.metal} />
          </mesh>
          <mesh castShadow position={tip} scale={[1, 1, 0.7]}>
            <sphereGeometry args={[prongRadius, 16, 12]} />
            <MetalMaterial finish={metalFinish} metal={config.metal} />
          </mesh>
        </group>
      ))}
    </>
  )
}

function Setting({
  animateOpalPlacement,
  config,
  lightAngle = 0,
  metalFinish = 'polished',
  recessFinish = 'patina',
  selectedOpal,
  transitionKey,
}: {
  animateOpalPlacement: boolean
  config: RingConfig
  lightAngle?: number
  metalFinish?: MetalFinishId
  recessFinish?: RecessFinishId
  selectedOpal?: BuilderOpal
  transitionKey: string
}) {
  const dimensions = getStoneDimensions(config, selectedOpal)
  const [width, height] = dimensions
  const profile = ringStyleGeometryProfiles[config.style]
  const contour = selectedOpal?.visual.contour
  const haloContour = useMemo(() => getHaloStoneContour(contour), [contour])
  const depthMm = getRenderableOpalDepthMm(selectedOpal)
  const depthProfile = useMemo(
    () => getCabochonDepthProfile(width, height, depthMm, config.style),
    [config.style, depthMm, height, width]
  )
  const bezelBottom = depthProfile.baseZ - 0.012
  const bezelTop = depthProfile.girdleZ + 0.025
  const outerBezelOffset = profile.bezelWallOffset + profile.bezelWallThickness / 2
  const usesOxidizedSeat =
    config.metal === 'sterling-silver' && (config.style === 'gemini' || config.style === 'coral')
  const outerRailThickness = profile.brightOuterRailThickness
  const bezelInnerOffset = profile.bezelWallOffset - profile.bezelWallThickness / 2
  const oxidizedSeatOuterOffset = outerBezelOffset - outerRailThickness
  const oxidizedSeatThickness = oxidizedSeatOuterOffset - bezelInnerOffset
  const oxidizedSeatOffset = bezelInnerOffset + oxidizedSeatThickness / 2
  const brightOuterRailOffset = outerBezelOffset - outerRailThickness / 2
  const bezelCapInnerOffset = profile.bezelLipOffset - profile.bezelLipRadius
  const patinaGroove = getPatinaGrooveProfile(depthProfile.girdleZ, profile.innerSeamRadius)
  const beadCount =
    profile.beadCount > 0
      ? getStyleBeadCount(config.style, config.shape, width, height, haloContour)
      : 0
  const beads = useMemo(() => {
    const variedBeads = applyHandmadeBeadVariation(
      evenlySpacedOutlinePoints(
        config.shape,
        width,
        height,
        profile.haloOffset,
        beadCount,
        profile.haloPhase,
        config.style,
        haloContour
      ),
      profile.beadVariation,
      profile.beadFlattening,
      profile.beadAsymmetry
    )
    return fuseContactingHaloBeads(
      coalesceOverlappingHaloBeads(variedBeads, profile.beadRadius),
      profile.beadRadius,
      profile.beadMinimumOverlap,
      profile.beadTangentialStretchMax
    )
  }, [
    beadCount,
    config.shape,
    config.style,
    haloContour,
    height,
    profile.beadRadius,
    profile.beadFlattening,
    profile.beadAsymmetry,
    profile.beadMinimumOverlap,
    profile.beadTangentialStretchMax,
    profile.beadVariation,
    profile.haloOffset,
    profile.haloPhase,
    width,
  ])
  const haloSupportContour = useMemo(
    () =>
      getGrainDerivedHaloSupportOutline({
        beadRadius: profile.beadRadius,
        beads,
        bezelOuterOffset: outerBezelOffset,
        contour,
        coverage: profile.haloSupportCoverage,
        haloContour,
        haloOffset: profile.haloOffset,
        height,
        shape: config.shape,
        style: config.style,
        valleyCoverage: profile.haloValleySupportCoverage,
        width,
      }),
    [
      beads,
      config.shape,
      config.style,
      contour,
      haloContour,
      height,
      outerBezelOffset,
      profile.beadRadius,
      profile.haloOffset,
      profile.haloSupportCoverage,
      profile.haloValleySupportCoverage,
      width,
    ]
  )

  const clawCount = clawCounts[config.setting]

  if (clawCount) {
    return (
      <group>
        <SettingBase
          config={config}
          dimensions={dimensions}
          bottomOffset={outerBezelOffset - profile.cupTaper}
          bottomZ={bezelBottom - profile.cupDepth}
          metalFinish={metalFinish}
          topOffset={outerBezelOffset}
          topZ={depthProfile.baseZ + 0.003}
          contour={contour}
        />
        <ClawProngs
          bottomZ={bezelBottom - profile.cupDepth}
          config={config}
          contour={contour}
          count={clawCount}
          dimensions={dimensions}
          girdleZ={depthProfile.girdleZ}
          metalFinish={metalFinish}
        />
        <SettlingOpalCabochon
          animate={animateOpalPlacement}
          config={config}
          dimensions={dimensions}
          lightAngle={lightAngle}
          selectedOpal={selectedOpal}
          settleStartOffset={getOpalSettleStartOffset(depthProfile, bezelTop)}
          transitionKey={transitionKey}
        />
      </group>
    )
  }

  return (
    <group>
      <SettingBase
        config={config}
        dimensions={dimensions}
        bottomOffset={outerBezelOffset - profile.cupTaper}
        bottomZ={bezelBottom - profile.cupDepth}
        metalFinish={metalFinish}
        topOffset={outerBezelOffset}
        topZ={depthProfile.baseZ + 0.003}
        contour={contour}
      />
      {usesOxidizedSeat ? (
        <>
          <BezelWall
            config={config}
            dimensions={dimensions}
            bottomZ={bezelBottom}
            finish="patina"
            offset={oxidizedSeatOffset}
            recessFinish={recessFinish}
            thickness={oxidizedSeatThickness}
            topZ={bezelTop}
            contour={contour}
          />
          <BezelWall
            config={config}
            dimensions={dimensions}
            bottomZ={bezelBottom}
            metalFinish={metalFinish}
            offset={brightOuterRailOffset}
            thickness={outerRailThickness}
            topZ={bezelTop}
            contour={contour}
          />
        </>
      ) : (
        <BezelWall
          config={config}
          dimensions={dimensions}
          bottomZ={bezelBottom}
          metalFinish={metalFinish}
          offset={profile.bezelWallOffset}
          thickness={profile.bezelWallThickness}
          topZ={bezelTop}
          contour={contour}
        />
      )}
      <ProfiledBezelLip
        config={config}
        contour={contour}
        depthProfile={depthProfile}
        dimensions={dimensions}
        innerOffset={bezelCapInnerOffset}
        metalFinish={metalFinish}
        outerOffset={outerBezelOffset}
        recessFinish={recessFinish}
        topZ={bezelTop + profile.bezelLipRadius * 0.18}
      />
      <BezelWall
        config={config}
        dimensions={dimensions}
        bottomZ={patinaGroove.bottomZ}
        finish="patina"
        offset={profile.innerSeamOffset}
        recessFinish={recessFinish}
        thickness={patinaGroove.thickness}
        topZ={patinaGroove.topZ}
        contour={contour}
      />

      {config.setting === 'beaded' && (
        <>
          <HaloSupport
            config={config}
            bottomZ={Math.max(bezelBottom, 0.008)}
            contour={haloSupportContour}
            recessFinish={recessFinish}
            topZ={0.026}
          />
          {profile.beadBridgeRadius > 0 && (
            <SolderBridges
              beads={beads}
              metal={config.metal}
              radius={profile.beadBridgeRadius}
              z={profile.beadBridgeZ}
            />
          )}
          {beads.map(
            ({ key, x, y, size, flattening, heightVariation, rotation, stretchX, stretchY }) => {
              // Sold Sun & Moon and Aurora rings use individually soldered beads.
              // Deterministic variation keeps the halo handmade without animating
              // or changing between renders.
              const usesHandmadeSurface = profile.beadShape === 'granulated'
              const solderTone = getSolderGrainTone(key, usesHandmadeSurface)
              const maximumTilt =
                profile.beadPrimitive === 'rounded-granule'
                  ? 0.07
                  : profile.beadPrimitive === 'faceted-organic-granule'
                    ? 0.12
                    : 0.1
              const grainTiltX = ((((key * 13) % 7) - 3) / 3) * maximumTilt
              const grainTiltY = ((((key * 17) % 9) - 4) / 4) * maximumTilt
              return (
                <group
                  key={key}
                  position={[x, y, 0.036 + heightVariation]}
                  rotation={[0, 0, rotation]}
                  scale={[size * stretchX, size * stretchY, flattening]}
                >
                  <mesh
                    castShadow
                    rotation={usesHandmadeSurface ? [grainTiltX, grainTiltY, 0] : undefined}
                  >
                    {profile.beadPrimitive === 'rounded-granule' && (
                      <RoundedSolderGeometry radius={profile.beadRadius} seed={key} />
                    )}
                    {profile.beadPrimitive === 'organic-granule' && (
                      <OrganicSolderGeometry radius={profile.beadRadius} seed={key} />
                    )}
                    {profile.beadPrimitive === 'faceted-organic-granule' && (
                      <FacetedOrganicSolderGeometry radius={profile.beadRadius} seed={key} />
                    )}
                    <SolderGrainMaterial
                      faceted={profile.beadPrimitive === 'faceted-organic-granule'}
                      organic={profile.beadPrimitive === 'organic-granule'}
                      metal={config.metal}
                      roughness={profile.beadRoughness}
                      tone={solderTone}
                    />
                  </mesh>
                </group>
              )
            }
          )}
        </>
      )}

      <SettlingOpalCabochon
        animate={animateOpalPlacement}
        config={config}
        dimensions={dimensions}
        lightAngle={lightAngle}
        selectedOpal={selectedOpal}
        settleStartOffset={getOpalSettleStartOffset(depthProfile, bezelTop)}
        transitionKey={transitionKey}
      />
    </group>
  )
}

function InnerBandHallmark({
  bandWidth,
  engravingFont = 'serif',
  engravingText,
  innerRadius,
  metal,
}: {
  bandWidth: number
  engravingFont?: EngravingFontId
  engravingText?: string
  innerRadius: number
  metal: RingConfig['metal']
}) {
  const hasCustom = Boolean(engravingText?.trim())
  const texture = useMemo(
    () => createHallmarkTexture(metal, engravingText, engravingFont),
    [engravingFont, engravingText, metal]
  )
  useEffect(() => () => texture?.dispose(), [texture])

  if (!texture) return null

  const stampRadius = Math.max(0.4, innerRadius - 0.0025)
  const stampHeight = Math.min(bandWidth * (hasCustom ? 0.82 : 0.62), hasCustom ? 0.145 : 0.1)
  const arcStart = hasCustom ? -0.56 : -0.48
  const arcLength = hasCustom ? 1.12 : 0.96
  const segments = hasCustom ? 48 : 32

  return (
    <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI]}>
      <cylinderGeometry
        args={[stampRadius, stampRadius, stampHeight, segments, 1, true, arcStart, arcLength]}
      />
      <meshStandardMaterial
        depthWrite={false}
        map={texture}
        metalness={0.25}
        opacity={hasCustom ? 0.94 : 0.78}
        roughness={0.72}
        side={BackSide}
        transparent
      />
    </mesh>
  )
}

function RingShank({
  metal,
  metalFinish = 'polished',
  radius,
  settingBaseY,
  settingHalfWidth,
  shoulderRadius,
  shoulderDepth,
  tubeRadius,
  tubeDepth,
  shoulderUnderlap,
  shoulderJoinDrop,
  shoulderTransition,
  shoulderBlendLengthMm,
  shoulderLandingLengthMm,
  crossSectionPower,
  shankInnerFacePower,
  shankForgedVariation,
  surfaceNormalVariation,
  surfaceSeed,
  metalRoughness,
  surfaceMaps,
}: {
  metal: RingConfig['metal']
  metalFinish?: MetalFinishId
  radius: number
  settingBaseY: number
  settingHalfWidth: number
  shoulderRadius: number
  shoulderDepth: number
  tubeRadius: number
  tubeDepth: number
  shoulderUnderlap: number
  shoulderJoinDrop: number
  shoulderTransition: number
  shoulderBlendLengthMm: number
  shoulderLandingLengthMm: number
  crossSectionPower: number
  shankInnerFacePower: number
  shankForgedVariation: number
  surfaceNormalVariation: number
  surfaceSeed: number
  metalRoughness: number
  surfaceMaps?: MetalSurfaceMaps | null
}) {
  const curve = useMemo(() => {
    return getRingShankCurve({
      radius,
      settingBaseY,
      settingHalfWidth,
      shoulderJoinDrop,
      shoulderLandingLengthMm,
      shoulderTransition,
      shoulderUnderlap,
    })
  }, [
    radius,
    settingBaseY,
    settingHalfWidth,
    shoulderJoinDrop,
    shoulderLandingLengthMm,
    shoulderTransition,
    shoulderUnderlap,
  ])
  const geometry = useMemo(() => {
    const tubularSegments = 160
    const radialSegments = 24
    const curveLength = curve.getLength()
    const positions: number[] = []
    const uvs: number[] = []
    const colours: number[] = []
    const indices: number[] = []
    const baseMetalColour = new Color(metalColours[metal])
    const forgedColour = new Color()

    for (let segment = 0; segment <= tubularSegments; segment += 1) {
      const progress = segment / tubularSegments
      const point = curve.getPointAt(progress)
      const tangent = curve.getTangentAt(progress).normalize()
      const inPlaneNormal = new Vector3(-tangent.y, tangent.x, 0).normalize()
      const toCentre = new Vector3(-point.x, -point.y, 0)
      if (inPlaneNormal.dot(toCentre) < 0) inPlaneNormal.multiplyScalar(-1)
      const blend = getShoulderBlendProgress(progress, curveLength, shoulderBlendLengthMm)
      const forgeFactor =
        metalFinish === 'polished' ? 0.3 : metalFinish === 'hammered' ? 1.35 : 0.65
      const widthForge =
        1 +
        Math.sin(progress * Math.PI * 10 + 0.35) * shankForgedVariation * forgeFactor +
        Math.sin(progress * Math.PI * 22 - 0.4) * shankForgedVariation * forgeFactor * 0.35
      const localHalfWidth = (shoulderRadius + (tubeRadius - shoulderRadius) * blend) * widthForge
      const localHalfDepth = shoulderDepth + (tubeDepth - shoulderDepth) * blend

      for (let side = 0; side < radialSegments; side += 1) {
        const angle = (side / radialSegments) * Math.PI * 2
        const { axial: throughBand, radial: acrossBand } = getDShankCrossSection(
          angle,
          crossSectionPower,
          shankInnerFacePower
        )
        positions.push(
          point.x + inPlaneNormal.x * acrossBand * localHalfDepth,
          point.y + inPlaneNormal.y * acrossBand * localHalfDepth,
          point.z + throughBand * localHalfWidth
        )
        uvs.push(progress * 4, side / radialSegments)
        const tone = getForgedMetalTone(progress, side / radialSegments)
        forgedColour.copy(baseMetalColour).multiplyScalar(tone)
        colours.push(forgedColour.r, forgedColour.g, forgedColour.b)
      }
    }

    for (let segment = 0; segment < tubularSegments; segment += 1) {
      const currentStart = segment * radialSegments
      const nextStart = (segment + 1) * radialSegments
      for (let side = 0; side < radialSegments; side += 1) {
        const nextSide = (side + 1) % radialSegments
        indices.push(
          currentStart + side,
          nextStart + side,
          nextStart + nextSide,
          currentStart + side,
          nextStart + nextSide,
          currentStart + nextSide
        )
      }
    }

    const capTopology = getRingShankCapTopology(tubularSegments, radialSegments)
    const startPoint = curve.getPointAt(0)
    const endPoint = curve.getPointAt(1)
    positions.push(startPoint.x, startPoint.y, startPoint.z, endPoint.x, endPoint.y, endPoint.z)
    uvs.push(0, 0.5, 4, 0.5)
    for (const progress of [0, 1]) {
      const tone = getForgedMetalTone(progress, 0)
      forgedColour.copy(baseMetalColour).multiplyScalar(tone)
      colours.push(forgedColour.r, forgedColour.g, forgedColour.b)
    }
    indices.push(...capTopology.indices)

    const nextGeometry = new BufferGeometry()
    nextGeometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    nextGeometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    nextGeometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
    nextGeometry.setIndex(indices)
    nextGeometry.computeVertexNormals()
    const finishMultiplier = metalFinishPresets[metalFinish].normalVariationMultiplier
    applyForgedNormalVariation(
      nextGeometry,
      surfaceNormalVariation * finishMultiplier,
      surfaceSeed
    )
    nextGeometry.computeBoundingSphere()
    return nextGeometry
  }, [
    crossSectionPower,
    curve,
    metal,
    metalFinish,
    shoulderBlendLengthMm,
    shoulderDepth,
    shoulderRadius,
    shankForgedVariation,
    shankInnerFacePower,
    surfaceNormalVariation,
    surfaceSeed,
    tubeDepth,
    tubeRadius,
  ])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh castShadow geometry={geometry}>
      <MetalMaterial
        finish={metalFinish}
        metal={metal}
        roughness={metalRoughness}
        surfaceMaps={surfaceMaps}
        vertexColors
      />
    </mesh>
  )
}

function ProceduralShank({
  bandWidth = 'classic',
  config,
  engravingFont,
  engravingText,
  metalFinish = 'polished',
  selectedOpal,
  surfaceMaps,
}: {
  bandWidth?: BandWidthId
  config: RingConfig
  engravingFont?: EngravingFontId
  engravingText?: string
  metalFinish?: MetalFinishId
  selectedOpal?: BuilderOpal
  surfaceMaps?: MetalSurfaceMaps | null
}) {
  const styleProfile = ringStyleGeometryProfiles[config.style]
  const widthScale = bandWidthPresets[bandWidth].widthScale
  const scaledShankRadius = styleProfile.shankRadius * widthScale
  const scaledShoulderRadius = styleProfile.shoulderRadius * widthScale
  const { measurements, stoneDimensions: dimensions } = getSettingPlacement(config, selectedOpal)
  const [stoneWidth, stoneHeight] = dimensions
  const shoulderAnchorHalfWidth = useMemo(
    () =>
      getSettingShoulderHalfWidth(
        { shape: config.shape, style: config.style },
        [stoneWidth, stoneHeight],
        selectedOpal?.visual.contour
      ),
    [config.shape, config.style, selectedOpal?.visual.contour, stoneHeight, stoneWidth]
  )

  return (
    <group>
      <RingShank
        metal={config.metal}
        metalFinish={metalFinish}
        radius={measurements.centreRadius}
        settingBaseY={measurements.outerRadius}
        settingHalfWidth={shoulderAnchorHalfWidth}
        shoulderDepth={styleProfile.shoulderDepth}
        shoulderRadius={scaledShoulderRadius}
        tubeDepth={styleProfile.shankDepth}
        tubeRadius={scaledShankRadius}
        shoulderUnderlap={styleProfile.shoulderUnderlap}
        shoulderJoinDrop={styleProfile.shoulderJoinDrop}
        shoulderTransition={styleProfile.shoulderTransition}
        shoulderBlendLengthMm={styleProfile.shoulderBlendLengthMm}
        shoulderLandingLengthMm={styleProfile.shoulderLandingLengthMm}
        crossSectionPower={styleProfile.crossSectionPower}
        shankInnerFacePower={styleProfile.shankInnerFacePower}
        shankForgedVariation={styleProfile.shankForgedVariation}
        surfaceNormalVariation={styleProfile.surfaceNormalVariation}
        surfaceSeed={styleProfile.surfaceSeed}
        metalRoughness={styleProfile.metalRoughness}
        surfaceMaps={surfaceMaps}
      />
      <InnerBandHallmark
        bandWidth={scaledShankRadius * 2}
        engravingFont={engravingFont}
        engravingText={engravingText}
        innerRadius={measurements.centreRadius - styleProfile.shankDepth}
        metal={config.metal}
      />
    </group>
  )
}

function RingModel({
  animateOpalPlacement,
  bandWidth = 'classic',
  config,
  engravingFont,
  engravingText,
  lightAngle = 0,
  metalFinish = 'polished',
  recessFinish = 'patina',
  selectedOpal,
  transitionKey,
}: {
  animateOpalPlacement: boolean
  bandWidth?: BandWidthId
  config: RingConfig
  engravingFont?: EngravingFontId
  engravingText?: string
  lightAngle?: number
  metalFinish?: MetalFinishId
  recessFinish?: RecessFinishId
  selectedOpal?: BuilderOpal
  transitionKey: string
}) {
  const { settingY } = getSettingPlacement(config, selectedOpal)
  const surfaceMaps = useMetalSurfaceMaps(metalFinish)

  return (
    <group>
      <ProceduralShank
        bandWidth={bandWidth}
        config={config}
        engravingFont={engravingFont}
        engravingText={engravingText}
        metalFinish={metalFinish}
        selectedOpal={selectedOpal}
        surfaceMaps={surfaceMaps}
      />

      <group position={[0, settingY, 0]} rotation={[settingRotationX, 0, 0]}>
        <Setting
          animateOpalPlacement={animateOpalPlacement}
          config={config}
          lightAngle={lightAngle}
          metalFinish={metalFinish}
          recessFinish={recessFinish}
          selectedOpal={selectedOpal}
          transitionKey={transitionKey}
        />
      </group>
    </group>
  )
}

function ApprovedAssetBoundsReporter({
  assembly,
  onChange,
  signature,
  view,
}: {
  assembly: RefObject<Group | null>
  onChange: (framing: ApprovedAssetFraming) => void
  signature: string
  view: RingView
}) {
  const { camera, invalidate, size } = useThree()

  useLayoutEffect(() => {
    if (!assembly.current || !('fov' in camera) || typeof camera.fov !== 'number') return
    const framing = getApprovedAssetFraming(
      assembly.current,
      getSceneCameraBasePosition(view),
      size.width / Math.max(1, size.height),
      camera.fov
    )
    if (!framing) return
    onChange(framing)
    invalidate()
  }, [assembly, camera, invalidate, onChange, signature, size.height, size.width, view])

  return null
}

function ApprovedRingModel({
  config,
  framingSignature,
  onFramingChange,
  selectedOpal,
  selection,
  view,
}: {
  config: RingConfig
  framingSignature: string
  onFramingChange: (framing: ApprovedAssetFraming) => void
  selectedOpal: BuilderOpal
  selection: Extract<RingRenderModelSelection, { kind: 'asset' }>
  view: RingView
}) {
  const assembly = useRef<Group>(null)
  const styleProfile = ringStyleGeometryProfiles[config.style]
  const placement = getSettingPlacement(config, selectedOpal)
  const [stoneWidth, stoneHeight] = placement.stoneDimensions
  const expectedJoins = useMemo(() => {
    const shoulderAnchorHalfWidth = getSettingShoulderHalfWidth(
      { shape: config.shape, style: config.style },
      [stoneWidth, stoneHeight],
      selectedOpal.visual.contour
    )
    return getRingShankLandmarks({
      radius: placement.measurements.centreRadius,
      settingBaseY: placement.measurements.outerRadius,
      settingHalfWidth: shoulderAnchorHalfWidth,
      shoulderJoinDrop: styleProfile.shoulderJoinDrop,
      shoulderLandingLengthMm: styleProfile.shoulderLandingLengthMm,
      shoulderTransition: styleProfile.shoulderTransition,
      shoulderUnderlap: styleProfile.shoulderUnderlap,
    })
  }, [
    config.shape,
    config.style,
    placement.measurements.centreRadius,
    placement.measurements.outerRadius,
    selectedOpal.visual.contour,
    stoneHeight,
    stoneWidth,
    styleProfile.shoulderJoinDrop,
    styleProfile.shoulderLandingLengthMm,
    styleProfile.shoulderTransition,
    styleProfile.shoulderUnderlap,
  ])
  const { scene } = useGLTF(selection.variant.asset.url)
  const prepared = useMemo(() => {
    const model = scene.clone(true)
    const metalSlots = new Set(selection.variant.materialSlots.metal)
    const patinaSlots = new Set(selection.variant.materialSlots.patina)
    const createdMaterials: Material[] = []
    const metalMaterial = new MeshPhysicalMaterial({
      clearcoat: 0.06,
      clearcoatRoughness: 0.36,
      color: metalColours[config.metal],
      envMapIntensity: 1.2,
      metalness: 0.96,
      roughness: 0.3,
    })
    const patinaMaterial = new MeshStandardMaterial({
      color: config.metal === 'sterling-silver' ? '#20211d' : '#5e5548',
      metalness: 0.58,
      roughness: 0.72,
    })
    createdMaterials.push(metalMaterial, patinaMaterial)

    const replaceMaterial = (material: Material): Material => {
      if (metalSlots.has(material.name)) return metalMaterial
      if (patinaSlots.has(material.name)) return patinaMaterial
      return material
    }

    model.traverse((object) => {
      if (!(object instanceof Mesh)) return
      object.castShadow = true
      object.receiveShadow = false
      object.material = Array.isArray(object.material)
        ? object.material.map(replaceMaterial)
        : replaceMaterial(object.material)
    })

    const referenceStoneName = selection.variant.nodes.referenceStone
    if (referenceStoneName) {
      const referenceStone = model.getObjectByName(referenceStoneName)
      if (referenceStone) referenceStone.visible = false
    }

    model.scale.setScalar(selection.variant.runtimeScale)
    let stoneAnchor
    try {
      if (selection.variant.assembly === 'authored-head-procedural-shank') {
        const left = getApprovedAssetAnchorTransform(
          model,
          selection.variant.nodes.shankJoinLeft,
          selection.variant.runtimeScale
        )
        const right = getApprovedAssetAnchorTransform(
          model,
          selection.variant.nodes.shankJoinRight,
          selection.variant.runtimeScale
        )
        const translation = getApprovedAssetJoinTranslation(
          left.position,
          right.position,
          expectedJoins.joinLeft,
          expectedJoins.joinRight,
          0.01
        )
        model.position.add(new Vector3(...translation))
      }
      stoneAnchor = getApprovedAssetAnchorTransform(
        model,
        selection.variant.nodes.stoneAnchor,
        selection.variant.runtimeScale
      )
    } catch (error) {
      createdMaterials.forEach((material) => material.dispose())
      throw error
    }

    return { createdMaterials, model, stoneAnchor }
  }, [config.metal, expectedJoins.joinLeft, expectedJoins.joinRight, scene, selection.variant])

  useEffect(
    () => () => prepared.createdMaterials.forEach((material) => material.dispose()),
    [prepared]
  )

  return (
    <group ref={assembly}>
      <primitive object={prepared.model} />
      {selection.variant.assembly === 'authored-head-procedural-shank' && (
        <ProceduralShank config={config} selectedOpal={selectedOpal} />
      )}
      <group
        position={prepared.stoneAnchor.position}
        quaternion={prepared.stoneAnchor.quaternion}
        scale={prepared.stoneAnchor.scale}
      >
        <OpalCabochon
          config={config}
          dimensions={getStoneDimensions(config, selectedOpal)}
          selectedOpal={selectedOpal}
        />
      </group>
      <ApprovedAssetBoundsReporter
        assembly={assembly}
        onChange={onFramingChange}
        signature={framingSignature}
        view={view}
      />
    </group>
  )
}

function StudioSceneSync({
  backgroundHex,
  exposure,
}: {
  backgroundHex: string
  exposure: number
}) {
  const { gl, invalidate, scene } = useThree()

  useEffect(() => {
    scene.background = new Color(backgroundHex)
    gl.toneMappingExposure = exposure
    invalidate()
  }, [backgroundHex, exposure, gl, invalidate, scene])

  return null
}

function StudioGroundShadow({
  backdrop,
  bandWidth = 'classic',
  config,
  keyLightPosition,
  selectedOpal,
  shadowColor,
  shadowOpacity,
}: {
  backdrop: StudioBackdropId
  bandWidth?: BandWidthId
  config: RingConfig
  keyLightPosition: readonly [number, number, number]
  selectedOpal?: BuilderOpal
  shadowColor: string
  shadowOpacity: number
}) {
  const { measurements } = getSettingPlacement(config, selectedOpal)
  const styleProfile = ringStyleGeometryProfiles[config.style]
  const widthScale = bandWidthPresets[bandWidth].widthScale
  // Seat the stone plinth right at the physical resting tangent of the bottom band edge
  const groundY = -(measurements.outerRadius + 0.008)
  const surfaceTextures = useMemo(() => createStudioSurfaceTextures(backdrop), [backdrop])
  const softShadowTexture = useMemo(
    () => createStudioSoftShadowTexture(shadowColor),
    [shadowColor]
  )
  useEffect(() => () => surfaceTextures?.dispose(), [surfaceTextures])
  useEffect(() => () => softShadowTexture?.dispose(), [softShadowTexture])

  // Project cast shadow cleanly opposite the overhead key light vector
  const [kx, ky, kz] = keyLightPosition
  const invY = 1 / Math.max(4, ky)
  const castShiftX = -kx * invY * 1.15
  const castShiftZ = -kz * invY * 1.15

  const contactWidth = Math.max(0.86, measurements.outerRadius * 0.96)
  const contactDepth = Math.max(0.28, styleProfile.shankRadius * widthScale * 3.4)
  const midWidth = contactWidth * 1.65
  const midDepth = Math.max(0.82, contactDepth * 2.4)
  const headShadowWidth = Math.max(1.55, measurements.outerRadius * 1.85)
  const headShadowDepth = Math.max(1.35, measurements.outerRadius * 1.55)

  const contactOpacity = Math.min(0.66, shadowOpacity * 3.1)
  const midOpacity = Math.min(0.36, shadowOpacity * 1.65)
  const headOpacity = Math.min(0.24, shadowOpacity * 1.1)

  return (
    <group position={[0, groundY, 0]}>
      {surfaceTextures && (
        <mesh position={[0, -0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.6, 64]} />
          <meshStandardMaterial
            alphaMap={surfaceTextures.alphaMap}
            bumpMap={surfaceTextures.bumpMap}
            bumpScale={backdrop === 'slate' ? 0.012 : 0.004}
            depthWrite={false}
            map={surfaceTextures.map}
            metalness={backdrop === 'slate' ? 0.06 : 0.01}
            roughness={backdrop === 'slate' ? 0.9 : 0.94}
            transparent
          />
        </mesh>
      )}
      {softShadowTexture && (
        <>
          {/* Layer 1: Wide softbox shadow projected from the upright opal head opposite keyLight */}
          <mesh
            position={[castShiftX * 1.35, 0.001, castShiftZ * 1.35]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[headShadowWidth, headShadowDepth, 1]}
            renderOrder={1}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              depthWrite={false}
              map={softShadowTexture}
              opacity={headOpacity}
              transparent
            />
          </mesh>
          {/* Layer 2: Soft directional ring-arch penumbra */}
          <mesh
            position={[castShiftX * 0.45, 0.002, castShiftZ * 0.45]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[midWidth, midDepth, 1]}
            renderOrder={2}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              depthWrite={false}
              map={softShadowTexture}
              opacity={midOpacity}
              transparent
            />
          </mesh>
          {/* Layer 3: Tight physical contact occlusion directly beneath the resting band tangent */}
          <mesh
            position={[0, 0.004, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[contactWidth, contactDepth, 1]}
            renderOrder={3}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              depthWrite={false}
              map={softShadowTexture}
              opacity={contactOpacity}
              transparent
            />
          </mesh>
        </>
      )}
    </group>
  )
}

export function RingScene({
  approvedAssetResetKey,
  backdrop = 'gallery',
  bandWidth = 'classic',
  config,
  allowMotion,
  engravingFont = 'serif',
  engravingText,
  lightAngle = 0,
  lowPowerMode = false,
  metalFinish = 'polished',
  onCanvasReady,
  onContextLost,
  onContextRestored,
  onApprovedAssetFailure,
  onRenderReady,
  recessFinish = 'patina',
  reduceMotion = false,
  renderModel,
  selectedOpal,
  view,
  zoomEnabled = true,
}: RingSceneProps) {
  const studioPreset = studioBackdropPresets[backdrop]
  const background = useMemo(
    () => new Color(studioPreset.canvasBackground),
    [studioPreset.canvasBackground]
  )
  const keyLightPosition = useMemo((): [number, number, number] => {
    const [baseX, baseY, baseZ] = studioPreset.keyPosition
    const radians = (lightAngle * Math.PI) / 180
    const cos = Math.cos(radians)
    const sin = Math.sin(radians)
    return [baseX * cos + baseZ * sin, baseY, -baseX * sin + baseZ * cos]
  }, [lightAngle, studioPreset.keyPosition])
  const rimLightPosition = useMemo((): [number, number, number] => {
    const radians = (lightAngle * 0.65 * Math.PI) / 180
    const cos = Math.cos(radians)
    const sin = Math.sin(radians)
    const baseX = 0.6
    const baseZ = 3.2
    return [baseX * cos + baseZ * sin, -2.2, -baseX * sin + baseZ * cos]
  }, [lightAngle])
  const [approvedFramingState, setApprovedFramingState] = useState<{
    framing: ApprovedAssetFraming
    key: string
  }>()
  const renderedOpal = useMemo(
    () => selectedOpal ?? getRingStyleReferenceOpal(config.style),
    [config.style, selectedOpal]
  )
  const framingTarget = useMemo(
    () => getRingFramingTarget(config, renderedOpal),
    [config, renderedOpal]
  )
  const renderSignature = useMemo(
    () =>
      JSON.stringify([
        backdrop,
        bandWidth,
        config,
        engravingFont,
        engravingText ?? '',
        lightAngle,
        metalFinish,
        recessFinish,
        renderedOpal,
        view,
      ]),
    [
      backdrop,
      bandWidth,
      config,
      engravingFont,
      engravingText,
      lightAngle,
      metalFinish,
      recessFinish,
      renderedOpal,
      view,
    ]
  )
  const opalTransitionKey = useMemo(
    () =>
      JSON.stringify([
        renderedOpal.id,
        renderedOpal.imageUrl,
        renderedOpal.visual.canonicalFace?.url,
      ]),
    [renderedOpal.id, renderedOpal.imageUrl, renderedOpal.visual.canonicalFace?.url]
  )
  const approvedFramingKey =
    renderModel.kind === 'asset'
      ? `${renderModel.variant.asset.sha256}:${renderSignature}`
      : 'procedural'
  const approvedFraming =
    approvedFramingState?.key === approvedFramingKey ? approvedFramingState.framing : undefined
  const handleApprovedFraming = useCallback(
    (framing: ApprovedAssetFraming) => {
      setApprovedFramingState((current) => {
        if (
          current?.key === approvedFramingKey &&
          Math.abs(current.framing.distance - framing.distance) < 0.0001 &&
          current.framing.target.every(
            (value, index) => Math.abs(value - framing.target[index]!) < 0.0001
          )
        ) {
          return current
        }
        return { framing, key: approvedFramingKey }
      })
    },
    [approvedFramingKey]
  )
  const activeFramingTarget: CameraVector =
    view === 'inside'
      ? [0, -0.18, 0]
      : view === 'macro'
        ? [0, 0.72, 0]
        : (approvedFraming?.target ?? framingTarget)

  return (
    <Canvas
      camera={{
        position: getSceneCameraBasePosition(view),
        up: getSceneCameraUp(view),
        fov: 32,
      }}
      dpr={lowPowerMode ? [1, 1.5] : [1, 2]}
      frameloop={allowMotion ? 'always' : 'demand'}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: lowPowerMode ? 'default' : 'high-performance',
        preserveDrawingBuffer: true,
      }}
      shadows={{ type: PCFShadowMap }}
      scene={{ background }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = SRGBColorSpace
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = studioPreset.exposure
        const canvas = gl.domElement
        canvas.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          if (canvas.isConnected) onContextLost()
        })
        canvas.addEventListener('webglcontextrestored', () => {
          if (canvas.isConnected) onContextRestored?.()
        })
        onCanvasReady?.(canvas)
      }}
    >
      <StudioSceneSync
        backgroundHex={studioPreset.canvasBackground}
        exposure={studioPreset.exposure}
      />
      <ambientLight intensity={studioPreset.ambientIntensity} />
      <hemisphereLight
        args={[studioPreset.hemiSky, studioPreset.hemiGround, studioPreset.hemiIntensity]}
      />
      <directionalLight
        castShadow
        position={keyLightPosition}
        intensity={studioPreset.keyIntensity}
        color={studioPreset.keyColor}
        shadow-bias={-0.0001}
        shadow-normalBias={0.035}
        shadow-radius={4}
        shadow-camera-bottom={-2.2}
        shadow-camera-far={16}
        shadow-camera-left={-2.2}
        shadow-camera-near={1}
        shadow-camera-right={2.2}
        shadow-camera-top={2.2}
        shadow-mapSize-height={lowPowerMode ? 1024 : 2048}
        shadow-mapSize-width={lowPowerMode ? 1024 : 2048}
      />
      <directionalLight
        position={[-4.2, 2.4, 3.4]}
        intensity={studioPreset.fillIntensity}
        color={studioPreset.fillColor}
      />
      <pointLight
        position={rimLightPosition}
        intensity={studioPreset.rimIntensity}
        color={studioPreset.rimColor}
      />

      <CameraPreset distance={approvedFraming?.distance} target={activeFramingTarget} view={view} />
      {onRenderReady && <RenderReadySignal key={renderSignature} onReady={onRenderReady} />}

      {renderModel.kind === 'asset' && selectedOpal ? (
        <ApprovedAssetErrorBoundary
          fallback={
            <RingModel
              animateOpalPlacement={!reduceMotion}
              bandWidth={bandWidth}
              config={config}
              engravingFont={engravingFont}
              engravingText={engravingText}
              lightAngle={lightAngle}
              metalFinish={metalFinish}
              recessFinish={recessFinish}
              selectedOpal={renderedOpal}
              transitionKey={opalTransitionKey}
            />
          }
          onFailure={onApprovedAssetFailure}
          resetKey={approvedAssetResetKey ?? approvedFramingKey}
        >
          <ApprovedRingModel
            config={config}
            framingSignature={approvedFramingKey}
            onFramingChange={handleApprovedFraming}
            selectedOpal={selectedOpal}
            selection={renderModel}
            view={view}
          />
        </ApprovedAssetErrorBoundary>
      ) : (
        <RingModel
          animateOpalPlacement={!reduceMotion}
          bandWidth={bandWidth}
          config={config}
          engravingFont={engravingFont}
          engravingText={engravingText}
          lightAngle={lightAngle}
          metalFinish={metalFinish}
          recessFinish={recessFinish}
          selectedOpal={renderedOpal}
          transitionKey={opalTransitionKey}
        />
      )}

      <StudioGroundShadow
        backdrop={backdrop}
        bandWidth={bandWidth}
        config={config}
        keyLightPosition={keyLightPosition}
        selectedOpal={renderedOpal}
        shadowColor={studioPreset.shadowColor}
        shadowOpacity={view === 'front' ? studioPreset.shadowOpacity * 0.75 : studioPreset.shadowOpacity}
      />

      <Environment key={backdrop} resolution={lowPowerMode ? 128 : 256}>
        {/* Continuous 360-degree luminous silk light-tent dome — eliminates black reflection voids on curved gold & silver */}
        <mesh scale={26}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshBasicMaterial color={studioPreset.envDomeColor} side={BackSide} />
        </mesh>
        {/* Wide luminous lower plinth bounce illuminating the underside & front curve of the shank */}
        <Lightformer
          form="circle"
          intensity={studioPreset.isDark ? 1.05 : 1.5}
          color={studioPreset.isDark ? '#c4cbd4' : '#f2eee7'}
          position={[0, -5.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={16}
        />
        {/* Primary overhead macro jewellery silk softbox */}
        <Lightformer
          form="rect"
          intensity={studioPreset.isDark ? 2.65 : 2.25}
          color="#fcfbf8"
          position={[-0.4, 5.2, 2.2]}
          rotation={[Math.PI / 2.6, 0, 0]}
          scale={[8.6, 4.8, 1]}
        />
        {/* Broad front camera-side fill diffuser so curved band front never crushes dark */}
        <Lightformer
          form="rect"
          intensity={studioPreset.isDark ? 1.75 : 1.45}
          color="#f8f6f2"
          position={[-0.8, 0.8, 6.2]}
          scale={[9.5, 6.0, 1]}
        />
        {/* Broad overhead back-rim catchlight separating metal edge from backdrop */}
        <Lightformer
          form="rect"
          intensity={studioPreset.isDark ? 3.1 : 2.5}
          color="#ffffff"
          position={[0.3, 4.6, -4.6]}
          rotation={[Math.PI / 5, 0, 0]}
          scale={[7.5, 1.8, 1]}
        />
        {/* Neutral studio silk wrap diffuser (left) */}
        <Lightformer
          form="rect"
          intensity={1.75}
          color="#f5f6f7"
          position={[-5.4, 1.4, 1.8]}
          rotation={[0, Math.PI / 2.1, 0]}
          scale={[7.2, 4.2, 1]}
        />
        {/* Neutral studio bounce diffuser (right) */}
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#f7f5f0"
          position={[5.4, 1.0, 1.8]}
          rotation={[0, -Math.PI / 2.1, 0]}
          scale={[7.2, 4.2, 1]}
        />
        {/* Soft upper-front silk fill eliminating concave inner-shoulder dark spots */}
        <Lightformer
          form="rect"
          intensity={studioPreset.isDark ? 1.45 : 1.3}
          color="#f7f2ea"
          position={[2.8, 3.2, 4.8]}
          rotation={[Math.PI / 8, -Math.PI / 6, 0]}
          scale={[5.4, 2.8, 1]}
        />
        {/* Silky mid-pewter studio contour flags — crisp metallic modelling with zero dark blotches */}
        <Lightformer
          form="rect"
          intensity={0.68}
          color={studioPreset.isDark ? '#4a505c' : '#736f68'}
          position={[-4.6, 2.0, 3.6]}
          rotation={[0, Math.PI / 3.4, 0]}
          scale={[0.85, 4.4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.58}
          color={studioPreset.isDark ? '#464d59' : '#656970'}
          position={[5.0, 1.4, -2.6]}
          rotation={[0, -Math.PI / 1.55, 0]}
          scale={[1.05, 4.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.62}
          color={studioPreset.isDark ? '#4a505c' : '#76726a'}
          position={[-0.6, 4.0, 5.4]}
          rotation={[Math.PI / 9, 0, 0]}
          scale={[4.6, 0.48, 1]}
        />
      </Environment>

      <OrbitControls
        makeDefault
        target={activeFramingTarget}
        enableDamping
        dampingFactor={0.09}
        enablePan={false}
        enableZoom={zoomEnabled}
        minDistance={view === 'macro' ? 2.4 : 3.6}
        maxDistance={Math.max(8.5, (approvedFraming?.distance ?? 0) * 1.35)}
        autoRotate={allowMotion}
        autoRotateSpeed={0.55}
      />
    </Canvas>
  )
}
