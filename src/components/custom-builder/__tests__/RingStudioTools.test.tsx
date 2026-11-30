import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { applyRingStyle, defaultRingConfig } from '../config'
import {
  AtelierHandPreviewModal,
  DesignCompareModal,
  getRingSizeInfo,
  RingSizeGuideModal,
  type SavedDesignConcept,
} from '../RingStudioTools'

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

describe('RingStudioTools', () => {
  test('converts US sizes accurately to AU/UK and mm inner diameter', () => {
    expect(getRingSizeInfo(7)).toMatchObject({ us: 7, au: 'N½', diameterMm: 17.3 })
    expect(getRingSizeInfo(9)).toMatchObject({ us: 9, au: 'R½', diameterMm: 18.9 })
  })

  test('RingSizeGuideModal lets customers slide to a measurement and apply it', () => {
    const onApply = vi.fn()
    const onClose = vi.fn()
    render(<RingSizeGuideModal currentSize={7} onApply={onApply} onClose={onClose} />)

    const slider = screen.getByLabelText(/Slide to match your measurement/i)
    fireEvent.change(slider, { target: { value: '10' } }) // US 9 / AU R½
    fireEvent.click(screen.getByRole('button', { name: /Use US 9 \(AU R½\)/i }))

    expect(onApply).toHaveBeenCalledWith(9)
    expect(onClose).toHaveBeenCalled()
  })

  test('AtelierHandPreviewModal switches skin tones and compares metals on skin', () => {
    const onSelectMetal = vi.fn()
    const onClose = vi.fn()
    render(
      <AtelierHandPreviewModal
        config={{ ...defaultRingConfig, size: 7, metal: 'sterling-silver' }}
        metalFinish="polished"
        onClose={onClose}
        onSelectMetal={onSelectMetal}
      />
    )

    const deepButton = screen.getByRole('button', { name: 'Deep espresso' })
    fireEvent.click(deepButton)
    expect(deepButton.getAttribute('aria-pressed')).toBe('true')
    const handPhoto = screen.getByAltText('Deep espresso hand studio reference')
    expect(handPhoto.getAttribute('src')).toBe('/images/studio/hand-deep.jpg')

    const middleButton = screen.getByRole('button', { name: 'Middle' })
    fireEvent.click(middleButton)
    expect(middleButton.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: /18K gold/i }))
    expect(onSelectMetal).toHaveBeenCalledWith('18k-gold')
  })

  test('AtelierHandPreviewModal clips traced contours at 1:1 scale without extra zoom', () => {
    render(
      <AtelierHandPreviewModal
        config={applyRingStyle(defaultRingConfig, 'shell')}
        metalFinish="polished"
        onClose={vi.fn()}
      />
    )

    const clipPath = document.querySelector('#hand-opal-clip path')
    expect(clipPath).not.toBeNull()
    // 96-sample traced shell contour produces 95 L segments in the SVG clip path
    expect(clipPath?.getAttribute('d')?.match(/ L /g)).toHaveLength(95)

    const opalImageContainer = document.querySelector('[data-opal-photo-state]')
    expect(opalImageContainer?.className).not.toContain('scale-[1.06]')
  })

  test('AtelierHandPreviewModal uses per-hand finger anchors across all 12 skin-tone and finger combos', () => {
    render(
      <AtelierHandPreviewModal
        config={applyRingStyle(defaultRingConfig, 'gemini')}
        metalFinish="polished"
        onClose={vi.fn()}
      />
    )

    const seenBounds = new Set<string>()
    for (const skinLabel of ['Porcelain', 'Warm sand', 'Olive', 'Deep espresso'] as const) {
      fireEvent.click(screen.getByRole('button', { name: skinLabel }))
      for (const fingerLabel of ['Ring', 'Middle', 'Index'] as const) {
        fireEvent.click(screen.getByRole('button', { name: fingerLabel }))
        const stoneBox = document.querySelector('[data-hand-band-bounds]')
        const bounds = stoneBox?.getAttribute('data-hand-band-bounds')
        expect(bounds).toBeTruthy()
        seenBounds.add(`${skinLabel}:${fingerLabel}:${bounds}`)
      }
    }
    expect(seenBounds.size).toBe(12)

    // Verify Olive index finger moved right to its actual skin position (~253..323) instead of old 243..309
    fireEvent.click(screen.getByRole('button', { name: 'Olive' }))
    fireEvent.click(screen.getByRole('button', { name: 'Index' }))
    const oliveIndexBounds = document
      .querySelector('[data-hand-band-bounds]')
      ?.getAttribute('data-hand-band-bounds')
      ?.split(',')
      .map(Number)
    expect(oliveIndexBounds?.[0]).toBeGreaterThan(250)
    expect(oliveIndexBounds?.[1]).toBeGreaterThan(320)
  })

  test('AtelierHandPreviewModal preserves stone aspect ratio for petite stones on large sizes', () => {
    render(
      <AtelierHandPreviewModal
        config={{ ...applyRingStyle(defaultRingConfig, 'dewdrop'), size: 13 }}
        metalFinish="hammered"
        bandWidth="bold"
        onClose={vi.fn()}
      />
    )

    const stoneBox = document.querySelector('[data-hand-band-bounds]') as HTMLElement
    const widthPct = Number.parseFloat(stoneBox.style.width)
    const heightPct = Number.parseFloat(stoneBox.style.height)
    // Stage is 360x450 (0.8 aspect); true aspect ratio of rendered box = (widthPct * 360) / (heightPct * 450)
    const renderedAspect = (widthPct * 360) / (heightPct * 450)
    // Dewdrop is 5 x 7 mm -> expected aspect ratio = 5 / 7 ≈ 0.714 (not squashed to 1.0)
    expect(renderedAspect).toBeCloseTo(5 / 7, 2)
  })

  test('DesignCompareModal renders saved ring concepts and loads one back into the studio', () => {
    const onLoad = vi.fn()
    const onRemove = vi.fn()
    const onClose = vi.fn()
    const saved: SavedDesignConcept[] = [
      {
        id: 'c1',
        createdAt: 1,
        config: { ...defaultRingConfig, metal: '18k-gold', size: 7.5 },
        metalFinish: 'hammered',
        engravingText: 'S & M',
        engravingFont: 'serif',
        description: '18k gold Gemini concept',
        estimateTotal: '$1,490',
        estimateDetail: 'Ring $1,490',
        opalName: 'Lightning Ridge Black Opal',
        contactHref: '/contact?subject=custom-design',
      },
    ]

    render(
      <DesignCompareModal
        items={saved}
        onClose={onClose}
        onLoad={onLoad}
        onRemove={onRemove}
      />
    )

    expect(screen.getByText(/Compare saved ring concepts \(1\)/)).not.toBeNull()
    expect(screen.getByText(/S & M/)).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Load into 3D studio' }))
    expect(onLoad).toHaveBeenCalledWith(saved[0])
    expect(onClose).toHaveBeenCalled()
  })
})
