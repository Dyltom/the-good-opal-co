import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { parseBuilderStoneContour } from '../stone-contour'
import { soldReferenceContourCalibrations } from '../sold-reference-contours'

function assetSha256(assetPath: `/images/products/${string}`): string {
  return createHash('sha256')
    .update(readFileSync(join(process.cwd(), 'public', assetPath)))
    .digest('hex')
}

describe('sold-reference contour calibration', () => {
  test.each(Object.entries(soldReferenceContourCalibrations))(
    'keeps the %s reviewed outline parser-valid and source-addressed',
    (_, calibration) => {
      expect(parseBuilderStoneContour(calibration.contour)).toEqual(calibration.contour)
      expect(calibration.contour.radii).toHaveLength(96)
      expect(assetSha256(calibration.evidence.primaryAssetPath)).toBe(
        calibration.evidence.primaryAssetSha256
      )
      expect(calibration.evidence.shapeConfidence).toBeGreaterThanOrEqual(0.95)
      expect(calibration.evidence.edgeConfidence).toBeLessThanOrEqual(
        calibration.evidence.shapeConfidence
      )

      for (const frame of calibration.evidence.traceFrames) {
        const [left, top, right, bottom] = frame.bounds
        expect(assetSha256(frame.assetPath)).toBe(frame.sha256)
        expect(left).toBeGreaterThanOrEqual(0)
        expect(top).toBeGreaterThanOrEqual(0)
        expect(right).toBeLessThanOrEqual(1)
        expect(bottom).toBeLessThanOrEqual(1)
        expect(right).toBeGreaterThan(left)
        expect(bottom).toBeGreaterThan(top)
      }
    }
  )

  test('records only photographic face evidence, never inferred physical depth', () => {
    expect(
      Object.values(soldReferenceContourCalibrations).every(
        ({ evidence }) => evidence.method === 'reviewed-owned-photo-shape-v1'
      )
    ).toBe(true)
  })
})
