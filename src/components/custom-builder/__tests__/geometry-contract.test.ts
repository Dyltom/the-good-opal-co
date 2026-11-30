import { describe, expect, test } from 'vitest'
import {
  applyHandmadeBeadVariation,
  bezelLipCompression,
  cameraPositions,
  cameraUpVectors,
  cssSilhouetteClipPath,
  evenlySpacedOutlinePoints,
  fuseContactingHaloBeads,
  getBezelLipContactZ,
  getBezelWallContourPoints,
  getCabochonDepthProfile,
  getCameraPosition,
  getForgedMetalTone,
  getHaloBeadSurfaceGap,
  getOpalSettleTransform,
  getOpalSettleStartOffset,
  getPortraitFramingScale,
  getPatinaGrooveProfile,
  getRenderedStoneAspect,
  getRingFramingTarget,
  getRingMeasurements,
  getRingModelBounds,
  getRingShankCapTopology,
  getRingShankCurve,
  getRingShankLandmarks,
  getShoulderBlendProgress,
  getRenderableOpalDepthMm,
  getSettingOuterHalfWidth,
  getSettingShoulderHalfWidth,
  getSettingPlacement,
  getStoneDimensions,
  getStyleBeadCount,
  outlinePoint,
  projectWorldAxisToView,
  rotateSettingVectorToWorld,
  stoneDimensions,
  opalSettleApproachLift,
  opalSettleDurationSeconds,
  type CabochonDepthProfile,
  type CameraVector,
} from '../geometry'
import {
  applyRingStyle,
  defaultRingConfig,
  getRingStyleReferenceOpal,
  ringStyleGeometryProfiles,
  ringStyles,
  type BuilderOpal,
  type RingConfig,
} from '../config'

const measuredOpal: BuilderOpal = {
  id: 'reviewed-opal',
  name: 'Reviewed long opal',
  slug: 'reviewed-long-opal',
  imageUrl: '/reviewed-opal.jpg',
  imageAlt: 'Reviewed long opal',
  price: 125,
  stoneType: 'boulder-opal',
  stoneTypeLabel: 'Boulder opal',
  selectionKind: 'individual',
  renderStone: 'blue-green',
  visual: {
    silhouette: 'elongated',
    aspectRatio: 1.8,
    bodyColour: '#789a8d',
    flashColours: ['#50d9d0'],
    transmission: 0.1,
    patternSeed: 17,
    evidence: 'catalogue',
    recommendedStyle: 'gemini',
    dimensionsMm: { width: 8, length: 14, depth: 3.2 },
    dimensionEvidence: 'catalogue',
  },
}

function sampledExtents(shape: RingConfig['shape'], width: number, height: number) {
  const points = Array.from({ length: 1440 }, (_, index) =>
    outlinePoint(shape, (index / 1440) * Math.PI * 2, width, height)
  )
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  }
}

function sampleRenderedCabochonSurfaceZ(
  shape: RingConfig['shape'],
  width: number,
  height: number,
  point: readonly [number, number],
  depthProfile: CabochonDepthProfile
): number {
  const targetAngle = Math.atan2(point[1], point[0])
  let bestBoundary: readonly [number, number] = [width, 0]
  let bestError = Number.POSITIVE_INFINITY

  // Independent high-resolution sampling of the radial mesh construction in
  // RingScene. This deliberately does not call the contact solver.
  for (let index = 0; index < 8192; index += 1) {
    const boundary = outlinePoint(shape, (index / 8192) * Math.PI * 2, width, height)
    const boundaryAngle = Math.atan2(boundary[1], boundary[0])
    const error = Math.abs(
      Math.atan2(Math.sin(boundaryAngle - targetAngle), Math.cos(boundaryAngle - targetAngle))
    )
    if (error < bestError) {
      bestBoundary = boundary
      bestError = error
    }
  }

  const radialProgress = Math.min(
    1,
    Math.hypot(point[0], point[1]) / Math.hypot(bestBoundary[0], bestBoundary[1])
  )
  return (
    depthProfile.girdleZ +
    depthProfile.domeHeight * Math.pow(Math.max(0, 1 - radialProgress ** 2), 0.72)
  )
}

describe('custom ring geometry contract', () => {
  test('settles a selected opal with its fitted face footprint unchanged', () => {
    const startOffset = 0.081
    expect(getOpalSettleTransform(0, startOffset)).toEqual({
      offsetZ: startOffset,
      settled: false,
    })

    const halfway = getOpalSettleTransform(opalSettleDurationSeconds / 2, startOffset)
    expect(halfway.offsetZ).toBeCloseTo(startOffset / 32, 12)

    const opening = getOpalSettleTransform(opalSettleDurationSeconds * 0.1, startOffset)
    const contact = getOpalSettleTransform(opalSettleDurationSeconds * 0.9, startOffset)
    expect(opening.offsetZ).toBeGreaterThan(startOffset * 0.58)
    expect(opening.offsetZ).toBeLessThan(startOffset * 0.6)
    expect(contact.offsetZ).toBeLessThan(startOffset * 0.000_02)

    expect(getOpalSettleTransform(opalSettleDurationSeconds, startOffset)).toEqual({
      offsetZ: 0,
      settled: true,
    })
    expect(getOpalSettleTransform(0, startOffset, true)).toEqual({
      offsetZ: 0,
      settled: true,
    })
  })

  test.each(ringStyles.map(({ id }) => id))(
    'starts the %s opal inside its formed bezel and settles monotonically without bounce',
    (style) => {
      const config = applyRingStyle(defaultRingConfig, style)
      const [width, height] = getStoneDimensions(config)
      const depthProfile = getCabochonDepthProfile(width, height, undefined, style)
      const bezelTop = depthProfile.girdleZ + 0.025
      const startOffset = getOpalSettleStartOffset(depthProfile, bezelTop)
      const bezelClearance = bezelTop - depthProfile.baseZ
      const samples = Array.from(
        { length: 25 },
        (_, index) =>
          getOpalSettleTransform((index / 24) * opalSettleDurationSeconds, startOffset).offsetZ
      )

      expect(startOffset).toBeLessThanOrEqual(opalSettleApproachLift)
      expect(startOffset).toBeLessThan(bezelClearance)
      for (let index = 1; index < samples.length; index += 1) {
        expect(samples[index]!).toBeLessThanOrEqual(samples[index - 1]!)
        expect(samples[index]!).toBeGreaterThanOrEqual(0)
      }

      const travel = samples.slice(1).map((sample, index) => samples[index]! - sample)
      expect(travel[1]!).toBeLessThan(travel[0]!)
      expect(travel.at(-1)!).toBeLessThan(travel.at(-2)!)
      expect(samples.at(-1)).toBe(0)
    }
  )

  test('mounts the opal face outward and its long axis upright', () => {
    const faceNormal = rotateSettingVectorToWorld([0, 0, 1])
    const longStoneAxis = rotateSettingVectorToWorld([0, 1, 0])
    const stoneWidthAxis = rotateSettingVectorToWorld([1, 0, 0])

    expect(faceNormal).toEqual([0, 1, expect.closeTo(0, 12)])
    expect(longStoneAxis).toEqual([0, expect.closeTo(0, 12), -1])
    expect(stoneWidthAxis).toEqual([1, 0, 0])

    const target = getRingFramingTarget(defaultRingConfig)
    const frontProjection = projectWorldAxisToView(
      longStoneAxis,
      cameraPositions.front,
      target,
      cameraUpVectors.front
    )
    const faceProjection = projectWorldAxisToView(
      faceNormal,
      cameraPositions.front,
      target,
      cameraUpVectors.front
    )

    expect(Math.abs(frontProjection.horizontal)).toBeLessThan(0.01)
    expect(Math.abs(frontProjection.vertical)).toBeGreaterThan(0.99)
    expect(Math.abs(faceProjection.depth)).toBeGreaterThan(0.99)
  })

  test('keeps front, profile, and three-quarter views geometrically distinct', () => {
    const target = getRingFramingTarget(defaultRingConfig)
    const faceNormal = rotateSettingVectorToWorld([0, 0, 1])
    const projectedDepth = Object.fromEntries(
      (['front', 'profile', 'three-quarter'] as const).map((view) => [
        view,
        Math.abs(
          projectWorldAxisToView(faceNormal, cameraPositions[view], target, cameraUpVectors[view])
            .depth
        ),
      ])
    )

    expect(projectedDepth.front).toBeGreaterThan(0.98)
    expect(projectedDepth.profile).toBeGreaterThan(0.15)
    expect(projectedDepth.profile).toBeLessThan(0.25)
    expect(projectedDepth['three-quarter']).toBeGreaterThan(0.88)
    expect(projectedDepth['three-quarter']).toBeLessThan(0.95)
    expect(cameraPositions.front).toEqual([0, 5.8, 0.2])
    expect(cameraPositions['three-quarter']).toEqual([-2.2, 6.6, 1.6])
  })

  test('presents the setting on the top-right of the ring in three-quarter view', () => {
    const target = getRingFramingTarget(defaultRingConfig)
    const settingDirection = projectWorldAxisToView(
      [0, 1, 0],
      cameraPositions['three-quarter'],
      target,
      cameraUpVectors['three-quarter']
    )

    expect(settingDirection.horizontal).toBeGreaterThan(0)
    expect(settingDirection.vertical).toBeGreaterThan(0)
  })

  test('keeps the setting above the shank and reveals the opal edge in profile', () => {
    const settingNormal = rotateSettingVectorToWorld([0, 0, 1])
    const longStoneAxis = rotateSettingVectorToWorld([0, 1, 0])
    const ringPlaneNormal: CameraVector = [0, 0, 1]
    const cases = [
      ...ringStyles.map(({ id }) => {
        const config = applyRingStyle(defaultRingConfig, id)
        return { config, opal: getRingStyleReferenceOpal(id), label: id }
      }),
      {
        config: {
          ...applyRingStyle(defaultRingConfig, 'gemini'),
          shape: 'elongated',
        } satisfies RingConfig,
        opal: measuredOpal,
        label: measuredOpal.slug,
      },
    ]

    for (const { config, label, opal } of cases) {
      const target = getRingFramingTarget(config, opal)
      const settingProjection = projectWorldAxisToView(
        settingNormal,
        cameraPositions.profile,
        target,
        cameraUpVectors.profile
      )
      const stoneProjection = projectWorldAxisToView(
        longStoneAxis,
        cameraPositions.profile,
        target,
        cameraUpVectors.profile
      )
      const ringProjection = projectWorldAxisToView(
        ringPlaneNormal,
        cameraPositions.profile,
        target,
        cameraUpVectors.profile
      )

      // The setting normal is physical world Y. It must remain visually vertical
      // so every style's head sits above its shoulders rather than beside them.
      expect(Math.abs(settingProjection.horizontal), label).toBeLessThan(0.01)
      expect(settingProjection.vertical, label).toBeGreaterThan(0.9)
      // Profile should show mostly the opal edge and ring loop, with enough
      // obliqueness to retain a readable sliver of the selected stone face.
      expect(Math.abs(stoneProjection.depth), label).toBeGreaterThan(0.8)
      expect(Math.abs(ringProjection.depth), label).toBeGreaterThan(0.8)
      expect(Math.abs(settingProjection.depth), label).toBeGreaterThan(0.15)
      expect(Math.abs(settingProjection.depth), label).toBeLessThan(0.25)
    }
  })

  test('scales portrait cameras without changing the selected view direction ratios', () => {
    expect(getPortraitFramingScale(1200, 800)).toBe(1)
    expect(getPortraitFramingScale(390, 844)).toBe(1.32)
    expect(getPortraitFramingScale(768, 1024)).toBe(1)

    const landscape = getCameraPosition('three-quarter', 1200, 800)
    const portrait = getCameraPosition('three-quarter', 390, 844)
    portrait.forEach((coordinate, index) => {
      expect(coordinate / landscape[index]!).toBeCloseTo(1.32, 12)
    })
  })

  test('keeps forged metal tone variation subtle and deterministic', () => {
    const tones = Array.from({ length: 161 }, (_, curveIndex) =>
      Array.from({ length: 24 }, (_, crossSectionIndex) =>
        getForgedMetalTone(curveIndex / 160, crossSectionIndex / 24)
      )
    ).flat()

    expect(getForgedMetalTone(0.4, 0.7)).toBe(getForgedMetalTone(0.4, 0.7))
    expect(Math.min(...tones)).toBeGreaterThanOrEqual(0.93)
    expect(Math.max(...tones)).toBeLessThanOrEqual(0.99)
    expect(new Set(tones.map((tone) => tone.toFixed(5))).size).toBeGreaterThan(100)
  })

  test('closes both forged shank landings with oppositely wound triangle fans', () => {
    const tubularSegments = 160
    const radialSegments = 24
    const topology = getRingShankCapTopology(tubularSegments, radialSegments)
    const ringVertexCount = (tubularSegments + 1) * radialSegments
    const startTriangles = Array.from({ length: radialSegments }, (_, side) =>
      topology.indices.slice(side * 6, side * 6 + 3)
    )
    const endTriangles = Array.from({ length: radialSegments }, (_, side) =>
      topology.indices.slice(side * 6 + 3, side * 6 + 6)
    )

    expect(topology.startCenterIndex).toBe(ringVertexCount)
    expect(topology.endCenterIndex).toBe(ringVertexCount + 1)
    expect(topology.indices).toHaveLength(radialSegments * 6)
    expect(startTriangles[0]).toEqual([ringVertexCount, 1, 0])
    expect(startTriangles.at(-1)).toEqual([ringVertexCount, 0, radialSegments - 1])
    expect(endTriangles[0]).toEqual([
      ringVertexCount + 1,
      tubularSegments * radialSegments,
      tubularSegments * radialSegments + 1,
    ])
    expect(endTriangles.at(-1)).toEqual([
      ringVertexCount + 1,
      tubularSegments * radialSegments + radialSegments - 1,
      tubularSegments * radialSegments,
    ])
  })

  test('seats the bezel exactly on top of the shank', () => {
    const placement = getSettingPlacement(defaultRingConfig)
    const mountedBottom = rotateSettingVectorToWorld([0, 0, placement.settingBottom])
    const worldBottom = placement.settingY + mountedBottom[1]

    expect(worldBottom).toBeCloseTo(placement.measurements.outerRadius, 12)
    expect(placement.depthProfile.baseZ).toBeGreaterThan(placement.settingBottom)
    expect(placement.depthProfile.girdleZ).toBeGreaterThan(placement.depthProfile.baseZ)
  })

  test.each(ringStyles.map(({ id }) => id))(
    'keeps the %s stone, cup, and shank in one world-space assembly across ring sizes',
    (style) => {
      const reference = getRingStyleReferenceOpal(style)
      const profile = ringStyleGeometryProfiles[style]

      for (const size of [4, 7, 13]) {
        const config = {
          ...applyRingStyle(defaultRingConfig, style),
          size,
        } satisfies RingConfig
        const placement = getSettingPlacement(config, reference)
        const worldSettingBottom = placement.settingY + placement.settingBottom
        const worldCupBottom = worldSettingBottom - profile.cupDepth
        const worldStoneBase = placement.settingY + placement.depthProfile.baseZ
        const worldCupTop = worldStoneBase + 0.003

        expect(worldSettingBottom, `${style} size ${size}`).toBeCloseTo(
          placement.measurements.outerRadius,
          12
        )
        expect(worldCupBottom, `${style} size ${size}`).toBeLessThan(
          placement.measurements.outerRadius
        )
        expect(worldCupTop, `${style} size ${size}`).toBeGreaterThan(
          placement.measurements.outerRadius
        )
        expect(worldCupTop - worldStoneBase, `${style} size ${size}`).toBeCloseTo(0.003, 12)
      }
    }
  )

  test.each(ringStyles.map(({ id }) => id))(
    'joins the %s shoulder into the setting base without exposing its end cap',
    (style) => {
      const config = applyRingStyle(defaultRingConfig, style)
      const reference = getRingStyleReferenceOpal(style)
      const placement = getSettingPlacement(config, reference)
      const halfWidth = getSettingShoulderHalfWidth(
        { shape: config.shape, style },
        placement.stoneDimensions,
        reference.visual.contour
      )
      const profile = ringStyleGeometryProfiles[style]
      const landmarks = getRingShankLandmarks({
        radius: placement.measurements.centreRadius,
        settingBaseY: placement.measurements.outerRadius,
        settingHalfWidth: halfWidth,
        shoulderJoinDrop: profile.shoulderJoinDrop,
        shoulderLandingLengthMm: profile.shoulderLandingLengthMm,
        shoulderTransition: profile.shoulderTransition,
        shoulderUnderlap: profile.shoulderUnderlap,
      })

      expect(landmarks.joinLeft[1]).toBeLessThan(placement.measurements.outerRadius)
      expect(landmarks.joinRight[1]).toBeLessThan(placement.measurements.outerRadius)
      expect(landmarks.joinLeft[1] + profile.shoulderDepth).toBeGreaterThan(
        placement.measurements.outerRadius
      )
      expect(landmarks.joinRight[1] + profile.shoulderDepth).toBeGreaterThan(
        placement.measurements.outerRadius
      )
    }
  )

  test('recesses a flat patina groove into the stone seat instead of raising a dark cord', () => {
    const girdleZ = 0.028
    const radius = 0.008
    const groove = getPatinaGrooveProfile(girdleZ, radius)

    expect(groove.topZ).toBeLessThanOrEqual(girdleZ + 0.0005)
    expect(groove.bottomZ).toBeLessThan(girdleZ)
    expect(groove.thickness).toBeGreaterThanOrEqual(0.012)
  })

  test('centres every camera on the actual model bounds', () => {
    for (const size of [4, 7, 13]) {
      const config = { ...defaultRingConfig, size }
      const bounds = getRingModelBounds(config, measuredOpal)
      const target = getRingFramingTarget(config, measuredOpal)

      expect(bounds.top).toBeGreaterThan(0)
      expect(bounds.bottom).toBeLessThan(0)
      expect(target).toEqual([0, (bounds.top + bounds.bottom) / 2, 0])
      expect(target[1] - bounds.bottom).toBeCloseTo(bounds.top - target[1], 12)
    }
  })

  test('maps supported ring sizes to physical diameters monotonically', () => {
    const size4 = getRingMeasurements({ ...defaultRingConfig, size: 4 })
    const size13 = getRingMeasurements({ ...defaultRingConfig, size: 13 })
    const innerDiameter = (
      config: RingConfig,
      measurements: ReturnType<typeof getRingMeasurements>
    ) => (measurements.centreRadius - ringStyleGeometryProfiles[config.style].shankDepth) * 20

    expect(innerDiameter({ ...defaultRingConfig, size: 4 }, size4)).toBeCloseTo(14.8812, 4)
    expect(innerDiameter({ ...defaultRingConfig, size: 13 }, size13)).toBeCloseTo(22.1964, 4)
    expect(size13.centreRadius).toBeGreaterThan(size4.centreRadius)
    expect(size13.outerRadius).toBeGreaterThan(size4.outerRadius)
  })

  test.each(ringStyles.map(({ id }) => id))(
    'preserves the requested inside diameter for the %s shank',
    (style) => {
      const config = { ...defaultRingConfig, style, size: 7 }
      const measurements = getRingMeasurements(config)
      const radialThickness = ringStyleGeometryProfiles[style].shankDepth

      expect((measurements.centreRadius - radialThickness) * 20).toBeCloseTo(17.3196, 4)
      expect((measurements.outerRadius - measurements.centreRadius) * 10).toBeCloseTo(
        radialThickness * 10,
        12
      )
    }
  )

  test('keeps one exact inner opal seat through every collection construction', () => {
    for (const style of ringStyles) {
      const profile = ringStyleGeometryProfiles[style.id]
      const contour = getRingStyleReferenceOpal(style.id).visual.contour
      for (let index = 0; index < 360; index += 1) {
        const angle = (index / 360) * Math.PI * 2
        const contours = getBezelWallContourPoints(
          style.id,
          style.shape,
          angle,
          0.4,
          0.5,
          profile.bezelWallOffset,
          profile.bezelWallThickness,
          contour
        )
        const exactSeat = outlinePoint(
          style.shape,
          angle,
          0.4,
          0.5,
          profile.bezelWallOffset - profile.bezelWallThickness / 2,
          contour
        )
        expect(contours.inner).toEqual(exactSeat)
      }
    }
  })

  test('uses reviewed store measurements only for compatible catalogue silhouettes', () => {
    const measuredDimensions = getStoneDimensions(defaultRingConfig, measuredOpal)
    expect(measuredDimensions[0]).toBeCloseTo(0.4, 12)
    expect(measuredDimensions[1]).toBeCloseTo(0.7, 12)
    expect(getRenderedStoneAspect(defaultRingConfig, measuredOpal)).toBeCloseTo(4 / 7, 12)
    expect(getStoneDimensions({ ...defaultRingConfig, shape: 'round' }, measuredOpal)).toEqual([
      0.42, 0.42,
    ])
    expect(
      getStoneDimensions(defaultRingConfig, {
        ...measuredOpal,
        visual: { ...measuredOpal.visual, evidence: 'type-fallback' },
      })
    ).toEqual([0.4, 0.5])
    expect(
      getStoneDimensions(defaultRingConfig, {
        ...measuredOpal,
        selectionKind: 'parcel',
      })
    ).toEqual([0.4, 0.5])
  })

  test('preserves a catalogue silhouette aspect when an unmeasured stone needs scaling', () => {
    const dimensions = getStoneDimensions(defaultRingConfig, {
      ...measuredOpal,
      visual: {
        ...measuredOpal.visual,
        aspectRatio: 2.25,
        dimensionsMm: undefined,
        silhouette: 'elongated',
      },
    })

    expect(dimensions[0]).toBeCloseTo(0.32, 12)
    expect(dimensions[1]).toBeCloseTo(0.72, 12)
    expect(dimensions[1] / dimensions[0]).toBeCloseTo(2.25, 12)
  })

  test('uses plausible reviewed individual depth and ignores representative listings', () => {
    expect(getRenderableOpalDepthMm(measuredOpal)).toBe(3.2)
    expect(
      getRenderableOpalDepthMm({
        ...measuredOpal,
        visual: {
          ...measuredOpal.visual,
          dimensionsMm: { width: 4, length: 8, depth: 9 },
        },
      })
    ).toBe(3)
    expect(getRenderableOpalDepthMm({ ...measuredOpal, selectionKind: 'parcel' })).toBeUndefined()
    expect(
      getRenderableOpalDepthMm({
        ...measuredOpal,
        visual: { ...measuredOpal.visual, dimensionEvidence: undefined },
      })
    ).toBeUndefined()
    expect(
      getRenderableOpalDepthMm({
        ...measuredOpal,
        visual: { ...measuredOpal.visual, evidence: 'type-fallback' },
      })
    ).toBeUndefined()
  })

  test('caps both the visible seat and mounted dome independently from loose depth', () => {
    const shallow = getCabochonDepthProfile(0.4, 0.5, 1)
    const deep = getCabochonDepthProfile(0.4, 0.5, 10)
    const coral = getCabochonDepthProfile(0.5, 0.5, 10, 'coral')

    expect(shallow.domeHeight).toBeCloseTo(0.042, 12)
    expect(shallow.girdleZ - shallow.baseZ).toBeCloseTo(0.058, 12)
    expect(deep.domeHeight).toBeCloseTo(0.12, 12)
    expect(deep.girdleZ - deep.baseZ).toBeCloseTo(0.06, 12)
    expect(coral.girdleZ - coral.baseZ).toBeCloseTo(0.06, 12)
  })

  test('keeps unmeasured opal crowns visible above each sold setting profile', () => {
    expect(getCabochonDepthProfile(0.4, 0.5, undefined, 'gemini').domeHeight).toBeCloseTo(0.104, 12)
    expect(getCabochonDepthProfile(0.5, 0.5, undefined, 'coral').domeHeight).toBeCloseTo(0.095, 12)
    expect(getCabochonDepthProfile(0.4, 0.5, undefined, 'sun-moon').domeHeight).toBeCloseTo(0.1, 12)
    expect(getCabochonDepthProfile(0.4, 0.5, undefined, 'aurora').domeHeight).toBeCloseTo(0.09, 12)
  })

  test('keeps a measured store opal physically invariant across compatible styles', () => {
    const gemini = getCabochonDepthProfile(0.3, 0.35, 3, 'gemini')
    const coral = getCabochonDepthProfile(0.3, 0.35, 3, 'coral')
    const sunMoon = getCabochonDepthProfile(0.3, 0.35, 3, 'sun-moon')
    const aurora = getCabochonDepthProfile(0.3, 0.35, 3, 'aurora')

    expect(gemini).toEqual(coral)
    expect(gemini).toEqual(sunMoon)
    expect(gemini).toEqual(aurora)
    expect(gemini.domeHeight).toBeCloseTo(0.09, 12)
    expect(gemini.girdleZ - gemini.baseZ).toBeCloseTo(0.06, 12)
    expect(getCabochonDepthProfile(0.35, 0.4, 3.5, 'gemini').domeHeight).toBeCloseTo(0.105, 12)
    expect(getCabochonDepthProfile(0.265, 0.475, 2.5, 'gemini').domeHeight).toBeCloseTo(0.0795, 12)
  })

  test('seats every bezel lip against the cabochon surface without visible gaps', () => {
    const shapes = Object.keys(stoneDimensions) as RingConfig['shape'][]

    for (const style of ringStyles.map(({ id }) => id)) {
      const profile = ringStyleGeometryProfiles[style]
      for (const shape of shapes) {
        const [width, height] = stoneDimensions[shape]
        const depthProfile = getCabochonDepthProfile(width, height, 3.5, style)
        const outerBezelOffset = profile.bezelWallOffset + profile.bezelWallThickness / 2
        const innerOffset = profile.bezelLipOffset - profile.bezelLipRadius
        const thickness = outerBezelOffset - innerOffset
        const offset = innerOffset + thickness / 2

        for (let index = 0; index < 36; index += 1) {
          const angle = (index / 36) * Math.PI * 2
          const { inner } = getBezelWallContourPoints(
            style,
            shape,
            angle,
            width,
            height,
            offset,
            thickness
          )
          const contactZ = getBezelLipContactZ(shape, angle, width, height, inner, depthProfile)
          const surfaceZ = sampleRenderedCabochonSurfaceZ(shape, width, height, inner, depthProfile)

          expect(surfaceZ - contactZ).toBeCloseTo(bezelLipCompression, 3)
          expect(contactZ).toBeGreaterThanOrEqual(depthProfile.girdleZ - bezelLipCompression)
          expect(contactZ).toBeLessThan(depthProfile.girdleZ + depthProfile.domeHeight)
        }
      }
    }
  })

  test.each([
    ['round', 0.42, 0.42],
    ['oval', 0.4, 0.5],
    ['elongated', 0.35, 0.62],
    ['cushion', 0.5, 0.5],
    ['pear', 0.4, 0.5],
    ['heart', 0.5, 0.5],
  ] as const)('preserves documented %s silhouette extents', (shape, width, height) => {
    const extents = sampledExtents(shape, width, height)
    expect(extents.maxX - extents.minX).toBeCloseTo(width * 2, 2)
    // The handmade heart's lobe maximum falls between sampled angles.
    expect(extents.maxY - extents.minY).toBeCloseTo(height * 2, shape === 'heart' ? 3 : 8)
  })

  test('keeps the heart point down, lobes symmetric, and offsets finite', () => {
    const width = 0.5
    const height = 0.5
    const point = outlinePoint('heart', -Math.PI / 2, width, height)
    const notch = outlinePoint('heart', Math.PI / 2, width, height)
    const leftLobe = outlinePoint('heart', Math.PI / 2 + 0.45, width, height)
    const rightLobe = outlinePoint('heart', Math.PI / 2 - 0.45, width, height)

    expect(point[0]).toBeCloseTo(0, 12)
    expect(point[1]).toBeCloseTo(-height, 12)
    expect(leftLobe[0]).toBeCloseTo(-rightLobe[0], 12)
    expect(leftLobe[1]).toBeCloseTo(rightLobe[1], 12)
    expect(leftLobe[1]).toBeGreaterThan(notch[1])
    expect(notch[1]).toBeGreaterThan(height * 0.8)

    for (let index = 0; index < 360; index += 1) {
      const angle = (index / 360) * Math.PI * 2
      const base = outlinePoint('heart', angle, width, height)
      const expanded = outlinePoint('heart', angle, width, height, 0.03)
      expect(expanded.every(Number.isFinite)).toBe(true)
      expect(Math.hypot(expanded[0] - base[0], expanded[1] - base[1])).toBeCloseTo(0.03, 10)
    }
  })

  test('keeps the sold pear broad through its lower body before the final point', () => {
    const upperRight = outlinePoint('pear', Math.PI / 4, 1, 1)
    const lowerRight = outlinePoint('pear', -Math.PI / 4, 1, 1)

    expect(upperRight[0]).toBeGreaterThanOrEqual(0.74)
    expect(upperRight[0]).toBeLessThanOrEqual(0.83)
    expect(lowerRight[0]).toBeGreaterThanOrEqual(0.53)
    expect(lowerRight[0]).toBeLessThanOrEqual(0.61)
    const nearTip = outlinePoint('pear', Math.asin(-0.9), 1, 1)
    expect(nearTip[0]).toBeGreaterThanOrEqual(0.25)
    expect(nearTip[0]).toBeLessThanOrEqual(0.28)
    expect(outlinePoint('pear', -Math.PI / 2, 1, 1)).toEqual([expect.closeTo(0, 12), -1])
  })

  test('generates the workbench heart and pear clips from the 3D contour', () => {
    const heartClip = cssSilhouetteClipPath('heart')
    const pearClip = cssSilhouetteClipPath('pear')

    expect(heartClip).toMatch(/^polygon\(.+\)$/)
    expect(heartClip?.split(',')).toHaveLength(72)
    expect(heartClip).toContain('50% 100%')
    expect(pearClip).toMatch(/^polygon\(.+\)$/)
    expect(cssSilhouetteClipPath('oval')).toBeUndefined()
  })

  test('spaces handmade halo beads consistently along an oval perimeter', () => {
    const points = evenlySpacedOutlinePoints('oval', 0.4, 0.5, 0.08, 38)
    const chordLengths = points.map((point, index) => {
      const next = points[(index + 1) % points.length]!
      return Math.hypot(next.x - point.x, next.y - point.y)
    })
    const average = chordLengths.reduce((sum, length) => sum + length, 0) / chordLengths.length

    expect(points).toHaveLength(38)
    expect(new Set(points.map(({ key }) => key))).toHaveLength(38)
    expect(Math.max(...chordLengths) - Math.min(...chordLengths)).toBeLessThan(average * 0.16)
  })

  test('gives every photographed style plausible, distinct geometry', () => {
    const profiles = Object.entries(ringStyleGeometryProfiles)
    expect(profiles).toHaveLength(ringStyles.length)
    expect(new Set(profiles.map(([, profile]) => JSON.stringify(profile)))).toHaveLength(
      profiles.length
    )

    for (const [style, profile] of profiles) {
      const band = ringStyles.find((option) => option.id === style)?.band
      if (band === 'chunky') {
        expect(profile.shankRadius * 20, style).toBeGreaterThanOrEqual(4)
        expect(profile.shankRadius * 20, style).toBeLessThanOrEqual(6)
        expect(profile.shoulderRadius, style).toBeLessThan(profile.shankRadius)
      } else {
        expect(profile.shankRadius, style).toBeGreaterThanOrEqual(0.075)
        expect(profile.shankRadius, style).toBeLessThanOrEqual(0.11)
        expect(profile.shankRadius * 20, style).toBeGreaterThanOrEqual(1.5)
        expect(profile.shankRadius * 20, style).toBeLessThanOrEqual(2.2)
        expect(profile.shankDepth, style).toBeLessThan(profile.shankRadius)
        expect(profile.shoulderDepth, style).toBeLessThan(profile.shoulderRadius)
        expect(profile.crossSectionPower, style).toBeGreaterThanOrEqual(0.65)
        expect(profile.crossSectionPower, style).toBeLessThanOrEqual(0.95)
        expect(profile.shoulderRadius / profile.shankRadius, style).toBeGreaterThanOrEqual(0.73)
        expect(profile.shoulderRadius / profile.shankRadius, style).toBeLessThanOrEqual(0.85)
        expect(profile.shoulderBlendLengthMm, style).toBeGreaterThanOrEqual(1.3)
        expect(profile.shoulderBlendLengthMm, style).toBeLessThanOrEqual(1.5)
        expect(profile.shoulderLandingLengthMm, style).toBeGreaterThanOrEqual(1.1)
        expect(profile.shoulderLandingLengthMm, style).toBeLessThanOrEqual(1.3)
        expect(profile.shoulderUnderlap, style).toBeGreaterThanOrEqual(0.15)
        expect(profile.shoulderUnderlap, style).toBeLessThanOrEqual(0.19)
        expect(profile.shoulderJoinDrop, style).toBeGreaterThanOrEqual(0.02)
        expect(profile.shoulderJoinDrop, style).toBeLessThanOrEqual(0.03)
        expect(profile.shoulderDepth - profile.shoulderJoinDrop, style).toBeGreaterThanOrEqual(
          0.024
        )
        expect(profile.shoulderDepth - profile.shoulderJoinDrop, style).toBeLessThanOrEqual(0.03)
      }

      if (profile.beadCount > 0) {
        expect(profile.beadRadius, style).toBeGreaterThan(0)
        expect(profile.beadPitchMm, style).toBeGreaterThan(0)
        expect(profile.beadFlattening, style).toBeGreaterThanOrEqual(
          style === 'aurora' ? 0.48 : 0.56
        )
        expect(profile.beadFlattening, style).toBeLessThanOrEqual(0.7)
        expect(profile.haloOffset - profile.beadRadius, style).toBeGreaterThan(
          profile.bezelLipOffset
        )
      } else {
        expect(profile.beadRadius, style).toBe(0)
        expect(profile.haloOffset, style).toBe(0)
      }

      expect(profile.cupDepth, style).toBeGreaterThan(0.03)
      expect(profile.cupTaper, style).toBeGreaterThan(0.015)
      expect(profile.cupTaper, style).toBeLessThan(profile.bezelWallOffset + 0.02)
      expect(profile.shankForgedVariation, style).toBeGreaterThan(0)
      expect(profile.surfaceNormalVariation, style).toBeGreaterThanOrEqual(0.05)
      expect(profile.surfaceNormalVariation, style).toBeLessThanOrEqual(0.12)
      expect(Number.isInteger(profile.surfaceSeed), style).toBe(true)
    }
  })

  test.each([
    ['sun-moon', 'oval', 0.138],
    ['aurora', 'pear', 0.141],
  ] as const)(
    'fuses the %s grains without changing its sold outer head envelope',
    (style, shape, expectedOuterOffset) => {
      const profile = ringStyleGeometryProfiles[style]
      const [width, height] = stoneDimensions[shape]
      const beadCount = getStyleBeadCount(style, shape, width, height)
      const beads = fuseContactingHaloBeads(
        applyHandmadeBeadVariation(
          evenlySpacedOutlinePoints(
            shape,
            width,
            height,
            profile.haloOffset,
            beadCount,
            profile.haloPhase,
            style
          ),
          profile.beadVariation,
          profile.beadFlattening,
          profile.beadAsymmetry
        ),
        profile.beadRadius,
        profile.beadMinimumOverlap,
        profile.beadTangentialStretchMax
      )
      const gaps = beads.map((bead, index) =>
        getHaloBeadSurfaceGap(bead, beads[(index + 1) % beads.length]!, profile.beadRadius)
      )

      // The owned close-ups show individual grains and oxidized valleys, not a
      // stretched pearl chain. Low solder bridges span these bounded gaps.
      expect(Math.max(...gaps) * 10, style).toBeLessThanOrEqual(style === 'aurora' ? 0.4 : 0.18)
      expect(profile.haloOffset + profile.beadRadius, style).toBeCloseTo(expectedOuterOffset, 12)
      expect(profile.haloValleySupportCoverage, style).toBeGreaterThanOrEqual(0.9)
    }
  )

  test.each(ringStyles.map(({ id }) => id))(
    'keeps the %s shoulder transition monotonic, symmetric, and hidden beneath the head',
    (style) => {
      const config = { ...defaultRingConfig, ...applyRingStyle(defaultRingConfig, style) }
      const profile = ringStyleGeometryProfiles[style]
      const measurements = getRingMeasurements(config)
      const referenceDimensions = getStoneDimensions(config)

      for (const dimensions of [referenceDimensions, [0.25, 0.3], [1, 1.4]] as const) {
        const headHalfWidth = getSettingOuterHalfWidth(config, dimensions)
        const settingHalfWidth = getSettingShoulderHalfWidth(config, dimensions)
        const pathOptions = {
          radius: measurements.centreRadius,
          settingBaseY: measurements.outerRadius,
          settingHalfWidth,
          shoulderJoinDrop: profile.shoulderJoinDrop,
          shoulderLandingLengthMm: profile.shoulderLandingLengthMm,
          shoulderTransition: profile.shoulderTransition,
          shoulderUnderlap: profile.shoulderUnderlap,
        }
        const path = getRingShankLandmarks(pathOptions)

        expect(path.joinLeft[0]).toBeCloseTo(-path.joinRight[0], 12)
        expect(path.landingLeft[0]).toBeCloseTo(-path.landingRight[0], 12)
        expect(path.transitionLeft[0]).toBeCloseTo(-path.transitionRight[0], 12)
        expect(path.arcStart[0]).toBeCloseTo(-path.arcEnd[0], 12)
        expect(path.joinLeft[1]).toBeCloseTo(path.joinRight[1], 12)
        expect(path.landingLeft[1]).toBeCloseTo(path.landingRight[1], 12)
        expect(path.transitionLeft[1]).toBeCloseTo(path.transitionRight[1], 12)
        expect(path.arcStart[1]).toBeCloseTo(path.arcEnd[1], 12)

        // Moving from the buried left join into the circular shank must never
        // reverse horizontally or rise. The old overshooting waypoint produced
        // the hooked shoulders visible in profile.
        expect(path.joinLeft[0]).toBeGreaterThan(path.landingLeft[0])
        expect(path.joinLeft[1]).toBeCloseTo(path.landingLeft[1], 12)
        expect(path.landingLeft[0]).toBeGreaterThan(path.transitionLeft[0])
        expect(path.transitionLeft[0]).toBeGreaterThan(path.arcStart[0])
        expect(path.joinLeft[1]).toBeGreaterThan(path.transitionLeft[1])
        expect(path.transitionLeft[1]).toBeGreaterThan(path.arcStart[1])
        expect(Math.abs(path.joinLeft[0])).toBeLessThan(settingHalfWidth)
        expect(Math.abs(path.landingLeft[0])).toBeLessThan(settingHalfWidth)
        expect(settingHalfWidth).toBeLessThanOrEqual(headHalfWidth)
        if (config.setting === 'beaded') {
          expect(settingHalfWidth).toBeLessThan(headHalfWidth)
        }

        const curve = getRingShankCurve(pathOptions)
        const shoulderSamples = Array.from({ length: 401 }, (_, index) =>
          curve.getPointAt(index / 400)
        ).filter((point) => point.x <= 0 && point.y >= path.arcStart[1])
        for (let index = 1; index < shoulderSamples.length; index += 1) {
          const previous = shoulderSamples[index - 1]!
          const current = shoulderSamples[index]!
          expect(current.x).toBeLessThanOrEqual(previous.x + 0.000_001)
          expect(current.y).toBeLessThanOrEqual(previous.y + 0.000_001)
        }
      }
    }
  )

  test.each(ringStyles.map(({ id }) => id))(
    'keeps the %s shoulder taper and buried cap physical across ring sizes',
    (style) => {
      const profile = ringStyleGeometryProfiles[style]

      for (const size of [4, 7, 13]) {
        const config = applyRingStyle({ ...defaultRingConfig, size }, style)
        const measurements = getRingMeasurements(config)
        const dimensions = getStoneDimensions(config)
        const settingHalfWidth = getSettingShoulderHalfWidth(config, dimensions)
        const pathOptions = {
          radius: measurements.centreRadius,
          settingBaseY: measurements.outerRadius,
          settingHalfWidth,
          shoulderJoinDrop: profile.shoulderJoinDrop,
          shoulderLandingLengthMm: profile.shoulderLandingLengthMm,
          shoulderTransition: profile.shoulderTransition,
          shoulderUnderlap: profile.shoulderUnderlap,
        }
        const landmarks = getRingShankLandmarks(pathOptions)
        const curve = getRingShankCurve(pathOptions)
        const curveLength = curve.getLength()
        const blendEndProgress = profile.shoulderBlendLengthMm / 10 / curveLength
        const landingLengthMm = Math.abs(landmarks.landingLeft[0] - landmarks.joinLeft[0]) * 10
        const buriedCapDepthMm = (settingHalfWidth - Math.abs(landmarks.joinLeft[0])) * 10

        expect(getShoulderBlendProgress(0, curveLength, profile.shoulderBlendLengthMm)).toBe(0)
        expect(
          getShoulderBlendProgress(blendEndProgress, curveLength, profile.shoulderBlendLengthMm)
        ).toBeCloseTo(1, 12)
        expect(landingLengthMm).toBeCloseTo(profile.shoulderLandingLengthMm, 12)
        expect(buriedCapDepthMm).toBeGreaterThanOrEqual(profile.shoulderUnderlap * 10 - 0.001)
      }
    }
  )
})
