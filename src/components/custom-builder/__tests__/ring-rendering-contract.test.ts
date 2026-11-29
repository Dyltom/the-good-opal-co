import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'
import { hallmarkLabels } from '../procedural-textures'

const sceneSource = readFileSync(resolve(__dirname, '../RingScene.tsx'), 'utf8')

describe('photoreal ring rendering contract', () => {
  test('models a complete low bezel rather than a floating outline', () => {
    expect(sceneSource).toContain('function createSettingBaseGeometry(')
    expect(sceneSource).toContain('<SettingBase')
    expect(sceneSource).toContain('bottomZ={bezelBottom - profile.cupDepth}')
    expect(sceneSource).toContain('bottomOffset={outerBezelOffset - profile.cupTaper}')
    expect(sceneSource).toContain('topOffset={outerBezelOffset}')
    expect(sceneSource).toContain('topZ={depthProfile.baseZ + 0.003}')
    expect(sceneSource).toContain('const bezelCapInnerOffset =')
    expect(sceneSource).toContain('function createProfiledBezelLipGeometry(')
    expect(sceneSource).toContain('<ProfiledBezelLip')
    expect(sceneSource).toContain('profile.bezelLipProfile')
    expect(sceneSource).toContain("profile[ring + 1]?.finish === 'patina'")
    expect(sceneSource).toContain('finish="patina"')
    expect(sceneSource).toContain('getPatinaGrooveProfile(')
    expect(sceneSource).toContain('bottomZ={patinaGroove.bottomZ}')
    expect(sceneSource).toContain('thickness={patinaGroove.thickness}')
    expect(sceneSource).toContain('topZ={patinaGroove.topZ}')
    expect(sceneSource).not.toContain('<tubeGeometry args={[curve, 96, radius, 14, true]} />')
  })

  test('splits clean bezels into an oxidized seat and a profile-driven bright outer rail', () => {
    expect(sceneSource).toContain('<BezelWall\n        config={config}')
    expect(sceneSource).toContain('const usesOxidizedSeat =')
    expect(sceneSource).toContain('const outerRailThickness = profile.brightOuterRailThickness')
    expect(sceneSource).toContain('offset={oxidizedSeatOffset}')
    expect(sceneSource).toContain('thickness={oxidizedSeatThickness}')
    expect(sceneSource).toContain('offset={brightOuterRailOffset}')
    expect(sceneSource).toContain('thickness={outerRailThickness}')
    expect(sceneSource).toContain('finish="patina"')
    expect(sceneSource).not.toContain("? 'oxidized'\n            : 'metal'")
    expect(sceneSource).not.toContain("finish?: 'metal' | 'oxidized' | 'patina'")
  })

  test('drives each forged shank and shoulder join from its sold-style profile', () => {
    expect(sceneSource).toContain('getSettingShoulderHalfWidth(')
    expect(sceneSource).toContain('shoulderAnchorHalfWidth')
    expect(sceneSource).toContain('getRingShankCurve({')
    expect(sceneSource).toContain('getRingShankCapTopology(tubularSegments, radialSegments)')
    expect(sceneSource).toContain('positions.push(startPoint.x, startPoint.y, startPoint.z')
    expect(sceneSource).toContain('indices.push(...capTopology.indices)')
    expect(sceneSource).toContain(
      'getShoulderBlendProgress(progress, curveLength, shoulderBlendLengthMm)'
    )
    expect(sceneSource).toContain('shoulderLandingLengthMm')
    expect(sceneSource).toContain('getDShankCrossSection(')
    expect(sceneSource).toContain('shankInnerFacePower')
    expect(sceneSource).toContain('inPlaneNormal.dot(toCentre) < 0')
    expect(sceneSource).toContain('const radialSegments = 24')
    expect(sceneSource).toContain('shankForgedVariation')
    expect(sceneSource).toContain('getForgedMetalTone(progress, side / radialSegments)')
    expect(sceneSource).toContain("setAttribute('color', new Float32BufferAttribute(colours, 3))")
    expect(sceneSource).toContain('roughness={metalRoughness}')
    expect(sceneSource).toContain('vertexColors')
    expect(sceneSource).not.toContain('const startCentre = positions.length / 3')
  })

  test('uses colour-managed PBR metals with studio lighting and soft ground shadows', () => {
    expect(sceneSource).toContain("color={vertexColors ? '#ffffff' : metalColours[metal]}")
    expect(sceneSource).toContain('metalness={isSterlingSilver ? 0.96 : 0.98}')
    expect(sceneSource).toContain('envMapIntensity={isSterlingSilver ? 1.15 : 1.24}')
    expect(sceneSource).toContain('gl.toneMapping = ACESFilmicToneMapping')
    expect(sceneSource).toContain('shadows={{ type: PCFShadowMap }}')
    expect(sceneSource).toContain('shadow-normalBias={0.035}')
    expect(sceneSource).toContain('<Environment key={backdrop} resolution={lowPowerMode ? 128 : 256}>')
    expect(sceneSource).toContain('color={studioPreset.envDomeColor}')
    expect(sceneSource).toContain('<StudioGroundShadow')
    expect(sceneSource).toContain('createStudioSoftShadowTexture')
    expect(sceneSource).toContain("loader.setCrossOrigin('anonymous')")
    expect(sceneSource).not.toContain('<ContactShadows')
    expect(sceneSource).not.toContain('<shadowMaterial')
  })

  test('applies customer crop placement to the photographed opal texture', () => {
    expect(sceneSource).toContain('computePlacedPhotoCrop(')
    expect(sceneSource).toContain('constrainPhotoPlacementRotation(')
    expect(sceneSource).toContain('const rotation = (crop.rotation ?? 0) + customerPhotoRotation')
    expect(sceneSource).toContain('const [m00, m01, m02, m10, m11, m12] = transform.matrix')
    expect(sceneSource).toContain('photoTexture.matrix.set(m00, m01, m02, m10, m11, m12, 0, 0, 1)')
    expect(sceneSource).toContain('}, [sourcePhoto])')
  })

  test('settles opals without remounting or pulling their contour away from the bezel', () => {
    expect(sceneSource).toContain('transitionKey={opalTransitionKey}')
    expect(sceneSource).toContain('renderedOpal.visual.canonicalFace?.url')
    expect(sceneSource).not.toContain('renderedOpal.visual.contour?.radii')
    expect(sceneSource).not.toContain('key={renderedOpal.id}')
    expect(sceneSource).not.toContain('group.current.scale.set(')
    expect(sceneSource).not.toContain('group.current.rotation')
    expect(sceneSource).toContain('group.current.position.z = transform.offsetZ')
    expect(sceneSource).toContain(
      'settleStartOffset={getOpalSettleStartOffset(depthProfile, bezelTop)}'
    )
    expect(sceneSource).toContain(
      'const shouldAnimate = animate && previousTransitionKey.current !== transitionKey'
    )
    expect(sceneSource).toContain('else invalidate()')
    expect(sceneSource).toContain('animateOpalPlacement={!reduceMotion}')
  })

  test('assembles approved assets at their authored anchors and frames their visible bounds', () => {
    expect(sceneSource).toContain('getApprovedAssetAnchorTransform(')
    expect(sceneSource).toContain('scale={prepared.stoneAnchor.scale}')
    expect(sceneSource).toContain("selection.variant.assembly === 'authored-head-procedural-shank'")
    expect(sceneSource).toContain('<ProceduralShank config={config} selectedOpal={selectedOpal} />')
    expect(sceneSource).toContain('getApprovedAssetJoinTranslation(')
    expect(sceneSource).toContain('model.position.add(new Vector3(...translation))')
    expect(sceneSource).toContain('<ApprovedAssetErrorBoundary')
    expect(sceneSource).toContain('onFailure={onApprovedAssetFailure}')
    expect(sceneSource).toContain('resetKey={approvedAssetResetKey ?? approvedFramingKey}')
    expect(sceneSource).toContain('Approved ring asset failed; using procedural concept:')
    expect(sceneSource).toContain('<ApprovedAssetBoundsReporter')
    expect(sceneSource).toContain('target={activeFramingTarget}')
    expect(sceneSource).toContain(
      'maxDistance={Math.max(8.5, (approvedFraming?.distance ?? 0) * 1.35)}'
    )
  })

  test('keeps the physical opal independent from collection-edge variation', () => {
    expect(sceneSource).toContain(
      'const [x, y] = outlinePoint(shape, angle, width, height, 0, contour)'
    )
    expect(sceneSource).not.toContain(
      'const [x, y] = soldStyleOutlinePoint(style, shape, angle, width, height)\n      positions.push(x * radius'
    )
  })

  test('preserves catalogue pixels and uses fused style-specific solder grains', () => {
    expect(sceneSource).toContain('<meshPhysicalMaterial\n            attach="material-0"')
    expect(sceneSource).toContain('map={photoTexture}')
    expect(sceneSource).toContain('color="#ffffff"')
    expect(sceneSource).toContain('toneMapped={false}')
    expect(sceneSource).toContain("profile.beadPrimitive === 'rounded-granule'")
    expect(sceneSource).toContain('function RoundedSolderGeometry')
    expect(sceneSource).toContain(
      '<RoundedSolderGeometry radius={profile.beadRadius} seed={key} />'
    )
    expect(sceneSource).toContain('function OrganicSolderGeometry')
    expect(sceneSource).toContain("profile.beadPrimitive === 'organic-granule'")
    expect(sceneSource).toContain(
      '<OrganicSolderGeometry radius={profile.beadRadius} seed={key} />'
    )
    expect(sceneSource).toContain("profile.beadPrimitive === 'faceted-organic-granule'")
    expect(sceneSource).toContain('function FacetedOrganicSolderGeometry')
    expect(sceneSource).toContain('new SphereGeometry(radius, 24, 16)')
    expect(sceneSource).toContain(
      '<FacetedOrganicSolderGeometry radius={profile.beadRadius} seed={key} />'
    )
    expect(sceneSource).toContain("faceted={profile.beadPrimitive === 'faceted-organic-granule'}")
    expect(sceneSource).not.toContain('lobeOffset')
    expect(sceneSource).toContain('usesHandmadeSurface ? [grainTiltX, grainTiltY, 0] : undefined')
    expect(sceneSource).toContain('<SolderGrainMaterial')
    expect(sceneSource).toMatch(
      /function SolderGrainMaterial[\s\S]*facetedSolderColour[\s\S]*envMapIntensity=\{faceted \? 1\.22 : organic \? 1\.2 : 1\.26\}/
    )
    expect(sceneSource).toContain('faceted ? 1.22 : organic ? 1.2 : 1.26')
    expect(sceneSource).toContain("organic={profile.beadPrimitive === 'organic-granule'}")
    expect(sceneSource).toContain('getSolderGrainTone(key, usesHandmadeSurface)')
    expect(sceneSource).not.toContain('flatShading={organic}')
    expect(sceneSource).not.toContain('flatShading={faceted}')
    expect(sceneSource).toContain('bottomZ={Math.max(bezelBottom, 0.008)}')
    expect(sceneSource).toContain('topZ={0.026}')
    expect(sceneSource).not.toContain('position={[0, 0, -profile.beadRadius * 0.38]}')
    expect(sceneSource).not.toContain('scale={[1.07, 1.07, 0.34]}')
    expect(sceneSource).not.toContain('auroraGrainColours')
    expect(sceneSource).not.toContain('flatShading\n      metalness={0.94}')
    expect(sceneSource).toContain('getGrainDerivedHaloSupportOutline({')
    expect(sceneSource).toContain('<HaloSupport')
    expect(sceneSource).toMatch(
      /function HaloSupport[\s\S]*<SolderSupportMaterial metal=\{config\.metal\}/
    )
    expect(sceneSource).toContain('function createSolderBridgeGeometry')
    expect(sceneSource).toContain('function SolderBridges')
    expect(sceneSource).toContain('<SolderBridges')
    expect(sceneSource).toContain('radius={profile.beadBridgeRadius}')
    expect(sceneSource).toContain('z={profile.beadBridgeZ}')
  })

  test('stamps the full brand name and matching purity mark on every metal hallmark', () => {
    for (const label of Object.values(hallmarkLabels)) {
      expect(label).toContain('THE GOOD OPAL CO')
    }
    expect(hallmarkLabels['sterling-silver']).toMatch(/^925\s/)
    expect(hallmarkLabels['9ct-gold']).toMatch(/^375\s/)
    expect(hallmarkLabels['white-gold']).toMatch(/^375 WG\s/)
    expect(hallmarkLabels['rose-gold']).toMatch(/^375 RG\s/)
    expect(hallmarkLabels['14k-gold']).toMatch(/^14K\s/)
    expect(hallmarkLabels['18k-gold']).toMatch(/^18K\s/)
    expect(hallmarkLabels.platinum).toMatch(/^PT950\s/)
  })
})
