import { buildOpenAiProductFeed } from '@/lib/merchant-feed'
import { getPublishedCatalog } from '@/lib/catalog-query'

export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  return new Response(buildOpenAiProductFeed(await getPublishedCatalog()), {
    headers: {
      'Content-Type': 'application/jsonl; charset=utf-8',
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=86400',
    },
  })
}
