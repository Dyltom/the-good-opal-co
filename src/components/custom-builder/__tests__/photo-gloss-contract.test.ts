import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

const sceneSource = readFileSync(resolve(__dirname, '../RingScene.tsx'), 'utf8')

describe('catalogue opal gloss contract', () => {
  test('preserves catalogue pixels and layers optical cabochon gloss and bezel seat shadow', () => {
    expect(sceneSource).toContain('<meshPhysicalMaterial\n            attach="material-0"')
    expect(sceneSource).toContain('map={photoTexture}')
    expect(sceneSource).toContain('color="#ffffff"')
    expect(sceneSource).toContain('toneMapped={false}')
    expect(sceneSource).not.toContain('emissiveMap={photoTexture}')
    expect(sceneSource).not.toContain('emissiveIntensity={0.16}')
    expect(sceneSource).toContain('clearcoat={0.94}')
    expect(sceneSource).toContain('roughness={0.14}')
    expect(sceneSource).toContain('ior={1.45}')
    expect(sceneSource).toContain('<ProductPhotoGloss')
    expect(sceneSource).toContain('flashColours={flashColours}')
    expect(sceneSource).toContain('lightAngle={lightAngle}')
    expect(sceneSource).toContain('uniform vec3 uLightDirection;')
    expect(sceneSource).toContain('vec3 halfDirection = normalize(galleryLight + viewDirection);')
    expect(sceneSource).toContain('gl_FragColor = vec4(highlightColour, alpha);')
    expect(sceneSource).toContain('cabochonSeatShadowFragmentShader')
    expect(sceneSource).toContain('blending={AdditiveBlending}')
    expect(sceneSource).toContain('depthWrite={false}')
    expect(sceneSource).not.toMatch(/photoGloss(?:Vertex|Fragment)Shader[\s\S]*sampler2D/)
  })

  test('keeps gloss optical and independent from animation time', () => {
    expect(sceneSource).toContain('vec3 shellPosition = position + normal * 0.0018;')
    expect(sceneSource).not.toMatch(/photoGloss(?:Vertex|Fragment)Shader[\s\S]*uTime/)
    expect(sceneSource).toContain("frameloop={allowMotion ? 'always' : 'demand'}")
  })
})
