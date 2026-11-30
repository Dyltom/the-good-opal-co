import type { BuilderStoneContourV1 } from './stone-contour'

export type SoldReferenceStyle = 'gemini' | 'coral' | 'sun-moon' | 'aurora' | 'shell'

interface SoldReferenceTraceFrame {
  assetPath: `/images/products/${string}`
  bounds: readonly [left: number, top: number, right: number, bottom: number]
  rotationDegrees?: 180
  sha256: string
  view: 'top' | 'near-top' | 'three-quarter'
}

export interface SoldReferenceContourCalibration {
  contour: BuilderStoneContourV1
  evidence: {
    edgeConfidence: number
    method: 'reviewed-owned-photo-shape-v1'
    primaryAssetPath: `/images/products/${string}`
    primaryAssetSha256: string
    shapeConfidence: number
    traceFrames: readonly SoldReferenceTraceFrame[]
  }
}

const reviewedOvalRadii = Array.from({ length: 96 }, () => 1)

const coralRadii = [
  1, 1.0021, 1.0086, 1.0195, 1.0349, 1.0548, 1.079, 1.1071, 1.1377, 1.1686, 1.1961, 1.2156, 1.2226,
  1.2156, 1.1961, 1.1686, 1.1377, 1.1071, 1.079, 1.0548, 1.0349, 1.0195, 1.0086, 1.0021, 1, 1.0021,
  1.0086, 1.0195, 1.0349, 1.0548, 1.079, 1.1071, 1.1377, 1.1686, 1.1961, 1.2156, 1.2226, 1.2156,
  1.1961, 1.1686, 1.1377, 1.1071, 1.079, 1.0548, 1.0349, 1.0195, 1.0086, 1.0021, 1, 1.0021, 1.0086,
  1.0195, 1.0349, 1.0548, 1.079, 1.1071, 1.1377, 1.1686, 1.1961, 1.2156, 1.2226, 1.2156, 1.1961,
  1.1686, 1.1377, 1.1071, 1.079, 1.0548, 1.0349, 1.0195, 1.0086, 1.0021, 1, 1.0021, 1.0086, 1.0195,
  1.0349, 1.0548, 1.079, 1.1071, 1.1377, 1.1686, 1.1961, 1.2156, 1.2226, 1.2156, 1.1961, 1.1686,
  1.1377, 1.1071, 1.079, 1.0548, 1.0349, 1.0195, 1.0086, 1.0021,
]

const auroraRadii = [
  0.9886, 1.0047, 1.0186, 1.0335, 1.0456, 1.0574, 1.0678, 1.0745, 1.0783, 1.0791, 1.0791, 1.0769,
  1.0721, 1.066, 1.0585, 1.0499, 1.0407, 1.0326, 1.0248, 1.0176, 1.0113, 1.0062, 1.0025, 1.0006,
  1.0006, 1.0025, 1.0062, 1.0113, 1.0176, 1.0248, 1.0326, 1.0407, 1.0499, 1.0585, 1.066, 1.0721,
  1.0769, 1.0791, 1.0791, 1.0783, 1.0745, 1.0678, 1.0574, 1.0456, 1.0335, 1.0186, 1.0047, 0.9886,
  0.9764, 0.9629, 0.9505, 0.9408, 0.9323, 0.9253, 0.9198, 0.916, 0.9146, 0.9146, 0.9171, 0.921,
  0.9268, 0.9315, 0.9315, 0.9282, 0.9239, 0.9239, 0.9284, 0.9379, 0.9548, 0.9747, 0.9927, 1, 1,
  0.9927, 0.9747, 0.9548, 0.9379, 0.9284, 0.9239, 0.9239, 0.9282, 0.9315, 0.9315, 0.9268, 0.921,
  0.9171, 0.9146, 0.9146, 0.916, 0.9198, 0.9253, 0.9323, 0.9408, 0.9505, 0.9629, 0.9746,
]

const shellRadii = [
  0.9678, 0.989, 1.0074, 1.0201, 1.0281, 1.035, 1.0451, 1.0527, 1.0538, 1.0508, 1.0444, 1.0339,
  1.0256, 1.0226, 1.0179, 1.0098, 1.0004, 0.9907, 0.9803, 0.9708, 0.9658, 0.964, 0.9585, 0.9484,
  0.9411, 0.9479, 0.9728, 1.0061, 1.0294, 1.0401, 1.0473, 1.0531, 1.0548, 1.0519, 1.0468, 1.0454,
  1.0506, 1.0575, 1.0631, 1.0638, 1.0578, 1.0482, 1.0445, 1.0369, 1.0241, 1.007, 0.9843, 0.9633,
  0.948, 0.9321, 0.9124, 0.892, 0.8732, 0.8561, 0.8408, 0.8294, 0.823, 0.8199, 0.8162, 0.8145,
  0.8181, 0.8252, 0.8331, 0.8427, 0.8532, 0.8628, 0.8839, 0.9285, 0.9694, 0.9885, 0.9926, 0.9983,
  1, 0.9958, 0.9924, 0.9709, 0.9207, 0.8691, 0.8358, 0.8183, 0.8093, 0.8043, 0.8007, 0.7968,
  0.7947, 0.7976, 0.8049, 0.8143, 0.8256, 0.8398, 0.8563, 0.8739, 0.8932, 0.9131, 0.9309, 0.9482,
]

function contour(radii: number[]): BuilderStoneContourV1 {
  return { version: 1, radii }
}

/**
 * Face-outline evidence from owned sold-ring photography. These records prove
 * a reviewed two-dimensional silhouette only. They do not prove depth,
 * underside construction, metal volume, or maker-approved CAD geometry.
 */
export const soldReferenceContourCalibrations: Readonly<
  Record<SoldReferenceStyle, SoldReferenceContourCalibration>
> = {
  gemini: {
    contour: contour([...reviewedOvalRadii]),
    evidence: {
      edgeConfidence: 0.78,
      method: 'reviewed-owned-photo-shape-v1',
      primaryAssetPath: '/images/products/20210819_101941.jpg',
      primaryAssetSha256: '7671bf5c20b5d06859c04a114afe4be65c4fbaeba81bacf628dcda948bad2c44',
      shapeConfidence: 0.96,
      traceFrames: [
        {
          assetPath: '/images/products/20210819_102417.jpg',
          bounds: [0.395, 0.396, 0.571, 0.608],
          sha256: '1d9ec639949f29a600b1759130f98d9b9d812a960e9c141f9d1b2fbf76105a11',
          view: 'top',
        },
        {
          assetPath: '/images/products/20210819_102712.jpg',
          bounds: [0.416, 0.369, 0.601, 0.585],
          sha256: '10dcebd270dd76c17c4c9894795e29eff5636f39661d7dd6b0c1ec20187d7e30',
          view: 'top',
        },
      ],
    },
  },
  coral: {
    contour: contour(coralRadii),
    evidence: {
      edgeConfidence: 0.86,
      method: 'reviewed-owned-photo-shape-v1',
      primaryAssetPath: '/images/products/20210819_101746.jpg',
      primaryAssetSha256: '242c2501cf4d094bb3bc9b013cbb588f502c5a8bd13e32ae1729b13bddd957c8',
      shapeConfidence: 0.98,
      traceFrames: [
        {
          assetPath: '/images/products/20210819_102402-1.jpg',
          bounds: [0.407, 0.406, 0.616, 0.588],
          sha256: '5122cb06995c9409a7ab9537fb64524a82c22592113a4c8c2f10334a7667b588',
          view: 'top',
        },
        {
          assetPath: '/images/products/20210819_101524.jpg',
          bounds: [0.385, 0.402, 0.615, 0.618],
          sha256: '358635328f01e35171bc81f47965e9f6ad5cbe0f63c4b28cfab18e641aba1f6e',
          view: 'top',
        },
      ],
    },
  },
  'sun-moon': {
    contour: contour([...reviewedOvalRadii]),
    evidence: {
      edgeConfidence: 0.75,
      method: 'reviewed-owned-photo-shape-v1',
      primaryAssetPath: '/images/products/20210819_102749.jpg',
      primaryAssetSha256: 'd95fadfe1001434847a48639f7653d0d7f94f24c384cad4193cfd806b0b9b703',
      shapeConfidence: 0.95,
      traceFrames: [
        {
          assetPath: '/images/products/20210819_102749.jpg',
          bounds: [0.388, 0.364, 0.621, 0.64],
          sha256: 'd95fadfe1001434847a48639f7653d0d7f94f24c384cad4193cfd806b0b9b703',
          view: 'near-top',
        },
      ],
    },
  },
  aurora: {
    contour: contour(auroraRadii),
    evidence: {
      edgeConfidence: 0.68,
      method: 'reviewed-owned-photo-shape-v1',
      primaryAssetPath: '/images/products/20210819_102625-1.jpg',
      primaryAssetSha256: 'b84bf2875aa24cad8ca54bafb0694031814fb8eb8ed78eeee441b0d49ef03698',
      shapeConfidence: 0.96,
      traceFrames: [
        {
          assetPath: '/images/products/20210819_102625-1.jpg',
          bounds: [0.408, 0.357, 0.604, 0.598],
          sha256: 'b84bf2875aa24cad8ca54bafb0694031814fb8eb8ed78eeee441b0d49ef03698',
          view: 'three-quarter',
        },
        {
          assetPath: '/images/products/20210819_102201.jpg',
          bounds: [0.404, 0.359, 0.616, 0.612],
          rotationDegrees: 180,
          sha256: '7d7e8e9455b094225a00de06c4e3ebcd4fd4ff5900df298c38e026df3e4b4ce8',
          view: 'three-quarter',
        },
      ],
    },
  },
  shell: {
    contour: contour(shellRadii),
    evidence: {
      edgeConfidence: 0.9,
      method: 'reviewed-owned-photo-shape-v1',
      primaryAssetPath: '/images/products/shell-freeform-bezel-opal-ring.jpg',
      primaryAssetSha256: 'b4f28646950ee697e31b7708e84611079ed81416dad4fe8774a794bd89dbdcd7',
      shapeConfidence: 0.97,
      traceFrames: [
        {
          assetPath: '/images/products/shell-freeform-bezel-opal-ring.jpg',
          bounds: [0.361, 0.3, 0.648, 0.62],
          sha256: 'b4f28646950ee697e31b7708e84611079ed81416dad4fe8774a794bd89dbdcd7',
          view: 'top',
        },
      ],
    },
  },
}
