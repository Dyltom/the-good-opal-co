import type { Payload } from 'payload'
import type { Media } from '@/types/payload-types'
import { caratWeight, pieceMetaLine } from '@/app/(marketing)/store/store-query'

const MEDIA_FILE_PATH = '/api/media/file/'

type MediaFinder = Pick<Payload, 'find'>

export type ImageSizer = (url: string | null | undefined) => string | undefined

export function cardImageUrl(media: Media | number | null | undefined): string | undefined {
  if (!media || typeof media === 'number') return undefined
  return media.sizes?.card?.url || media.url || undefined
}

function mediaFilename(url: string): string | undefined {
  try {
    const { pathname } = new URL(url, 'http://localhost')
    return pathname.startsWith(MEDIA_FILE_PATH) ? decodeURIComponent(pathname.slice(MEDIA_FILE_PATH.length)) : undefined
  } catch {
    return undefined
  }
}

async function cardUrlsByFilename(payload: MediaFinder, filenames: string[]): Promise<Map<string, string>> {
  if (filenames.length === 0) return new Map()
  try {
    const result = await payload.find({
      collection: 'media',
      where: { filename: { in: filenames } },
      depth: 0,
      limit: filenames.length,
      pagination: false,
      overrideAccess: true,
    })
    return new Map(
      (result?.docs ?? []).flatMap((media) => {
        const card = media.sizes?.card?.url
        return media.filename && card ? [[media.filename, card] as const] : []
      })
    )
  } catch {
    return new Map()
  }
}

export async function cardSizedImages(payload: MediaFinder, urls: Iterable<string | null | undefined>): Promise<ImageSizer> {
  const filenames = [...new Set([...urls].flatMap((url) => (url ? (mediaFilename(url) ?? []) : [])))]
  const cards = await cardUrlsByFilename(payload, filenames)
  return (url) => {
    if (!url) return undefined
    const filename = mediaFilename(url)
    return (filename && cards.get(filename)) || url
  }
}

async function metaBySlug(payload: MediaFinder, slugs: string[]): Promise<Map<string, string>> {
  if (slugs.length === 0) return new Map()
  try {
    const result = await payload.find({
      collection: 'products',
      where: { slug: { in: slugs } },
      depth: 0,
      limit: slugs.length,
      pagination: false,
      overrideAccess: true,
    })
    return new Map(
      (result?.docs ?? []).flatMap((product) => {
        const meta = pieceMetaLine({ ...product, carats: caratWeight(product) }).join(' · ')
        return product.slug && meta ? [[product.slug, meta] as const] : []
      })
    )
  } catch {
    return new Map()
  }
}

export async function withEmailDetails<T extends { image?: string | null | undefined; slug?: string | null | undefined }>(
  payload: MediaFinder,
  pieces: T[]
): Promise<(T & { meta?: string })[]> {
  const slugs = [...new Set(pieces.flatMap((piece) => (piece.slug ? [piece.slug] : [])))]
  const [sized, metas] = await Promise.all([cardSizedImages(payload, pieces.map((piece) => piece.image)), metaBySlug(payload, slugs)])
  return pieces.map((piece) => {
    const meta = piece.slug ? metas.get(piece.slug) : undefined
    return { ...piece, ...(piece.image ? { image: sized(piece.image) } : {}), ...(meta ? { meta } : {}) }
  })
}
