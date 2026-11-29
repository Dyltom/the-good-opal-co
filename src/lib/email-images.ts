import type { Payload } from 'payload'
import type { Media } from '@/types/payload-types'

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

export async function withCardImages<T extends { image?: string | null | undefined }>(payload: MediaFinder, pieces: T[]): Promise<T[]> {
  const sized = await cardSizedImages(payload, pieces.map((piece) => piece.image))
  return pieces.map((piece) => (piece.image ? { ...piece, image: sized(piece.image) } : piece))
}
