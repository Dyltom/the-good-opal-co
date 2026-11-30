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
