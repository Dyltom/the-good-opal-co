import type { Metadata } from 'next'
export const PRODUCTS_PER_PAGE = 24

export const STORE_VIEW_COOKIES = { three: 'store_three', details: 'store_details' } as const

export const STORE_SORTS = ['featured', 'newest', 'price-low', 'price-high', 'carat-high'] as const
export const STORE_SORT_LABELS: Record<StoreSort, string> = {
  featured: 'Featured',
  newest: 'Newest',
  'price-low': 'Price: low to high',
  'price-high': 'Price: high to low',
  'carat-high': 'Carat: high to low',
}
export const STORE_CATEGORIES = [
  ['opal-rings', 'Rings'],
  ['opal-necklaces', 'Necklaces'],
  ['opal-earrings', 'Earrings'],
  ['opal-bracelets', 'Bracelets'],
  ['raw-opals', 'Loose opals'],
  ['custom-commissions', 'Custom commissions'],
] as const
export const STORE_STONES = [
  ['black-opal', 'Black opal'],
  ['white-opal', 'White opal'],
  ['boulder-opal', 'Boulder opal'],
  ['crystal-opal', 'Crystal opal'],
  ['fire-opal', 'Fire opal'],
  ['matrix-opal', 'Matrix opal'],
  ['opal-doublet', 'Opal doublet'],
  ['opal-triplet', 'Opal triplet'],
] as const
export const STORE_ORIGINS = [
  ['lightning-ridge', 'Lightning Ridge, NSW'],
  ['coober-pedy', 'Coober Pedy, SA'],
  ['andamooka', 'Andamooka, SA'],
  ['mintabie', 'Mintabie, SA'],
  ['queensland', 'Queensland'],
  ['other-australian', 'Other Australian'],
] as const
export const STORE_MATERIALS = [
  ['sterling-silver', 'Sterling silver'],
  ['14k-gold', '14K gold'],
  ['18k-gold', '18K gold'],
  ['white-gold', 'White gold'],
  ['rose-gold', 'Rose gold'],
  ['platinum', 'Platinum'],
  ['none', 'Loose stone'],
] as const
export const STORE_METALS = STORE_MATERIALS.filter(([value]) => value !== 'none')
export const STORE_RING_SIZES = Array.from({ length: 21 }, (_, index) => {
  const size = String(3 + index / 2)
  return [size, `Size ${size}`] as const
})

type Range = readonly [value: string, label: string, min: number, max: number]

const PRICE_STEPS = [100, 250, 500, 1000, 2500, 5000]

export const STORE_PRICE_BANDS: readonly Pick<StoreQuery, 'priceMin' | 'priceMax'>[] = [undefined, ...PRICE_STEPS].map(
  (from, index) => {
    const to = PRICE_STEPS[index]
    return { priceMin: from, priceMax: to === undefined ? undefined : to - 0.01 }
  }
)

export const STORE_CARAT_RANGES = [
  ['under-1', 'Under 1 ct', 0, 1],
  ['1-3', '1 to 3 ct', 1, 3],
  ['3-6', '3 to 6 ct', 3, 6],
  ['6-plus', '6 ct and over', 6, Number.POSITIVE_INFINITY],
] as const satisfies readonly Range[]

export const STORE_FACETS = ['category', 'stone', 'origin', 'carat', 'metal', 'size'] as const
export type StoreFacet = (typeof STORE_FACETS)[number]

export const STORE_FACET_OPTIONS: Record<StoreFacet, readonly (readonly [string, string, ...unknown[]])[]> = {
  category: STORE_CATEGORIES,
  stone: STORE_STONES,
  origin: STORE_ORIGINS,
  carat: STORE_CARAT_RANGES,
  metal: STORE_METALS,
  size: STORE_RING_SIZES,
}

export const STORE_FACET_LABELS: Record<StoreFacet, string> = {
  category: 'Piece',
  stone: 'Stone',
  origin: 'Origin',
  carat: 'Carat weight',
  metal: 'Metal',
  size: 'Ring size',
}

const STORE_LABELS = new Map<string, string>([...STORE_CATEGORIES, ...STORE_STONES, ...STORE_ORIGINS, ...STORE_MATERIALS])

export function storeLabel(value: string): string {
  const label = STORE_LABELS.get(value) ?? value.replace(/-/g, ' ')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function facetOptionLabel(facet: StoreFacet, value: string): string {
  return STORE_FACET_OPTIONS[facet].find(([option]) => option === value)?.[1] ?? value
}

export type StoreSort = (typeof STORE_SORTS)[number]

function rangeOf(ranges: readonly Range[], value: number): string | undefined {
  return ranges.find(([, , min, max]) => value >= min && value < max)?.[0]
}

export function caratRangeOf(carats: number): string | undefined {
  return rangeOf(STORE_CARAT_RANGES, carats)
}

export function caratWeight(product: { weight?: number | null; weightUnit?: string | null }): number | undefined {
  return product.weightUnit === 'carats' && typeof product.weight === 'number' && product.weight > 0
    ? product.weight
    : undefined
}

export function pieceMetaLine(piece: { stoneType?: string | null | undefined; stoneOrigin?: string | null | undefined; carats?: number | null | undefined }): string[] {
  return [
    piece.stoneType ? storeLabel(piece.stoneType) : undefined,
    piece.stoneOrigin ? storeLabel(piece.stoneOrigin).split(',')[0] : undefined,
    piece.carats ? `${piece.carats} ct` : undefined,
  ].filter((value): value is string => Boolean(value))
}

export interface StoreQuery {
  search: string
  category: string[]
  stone: string[]
  origin: string[]
  carat: string[]
  metal: string[]
  size: string[]
  priceMin?: number
  priceMax?: number
  availability: 'available' | 'all'
  sort: StoreSort
  page: number
}

export type StoreSearchParams = Record<string, string | string[] | undefined>

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
}

function listValue(value: string | string[] | undefined, options: readonly (readonly [string, ...unknown[]])[]): string[] {
  const requested = new Set((Array.isArray(value) ? value : [value ?? '']).flatMap((entry) => entry.split(',')))
  return options.map(([option]) => option).filter((option) => requested.has(option))
}

const MAX_PRICE = 10_000_000

function priceBound(value: string | string[] | undefined): number | undefined {
  const text = firstValue(value).replace(/[\s$,]/g, '')
  if (!/^\d*\.?\d+$/.test(text)) return undefined
  const amount = Math.round(Number(text) * 100) / 100
  return amount > 0 && amount <= MAX_PRICE ? amount : undefined
}

export function priceRange(
  min: string | string[] | undefined,
  max: string | string[] | undefined
): Pick<StoreQuery, 'priceMin' | 'priceMax'> {
  const low = priceBound(min)
  const high = priceBound(max)
  const [from, to] = low !== undefined && high !== undefined && low > high ? [high, low] : [low, high]
  return { priceMin: from, priceMax: to }
}

const aud = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 })
const audCents = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: 2 })

function money(amount: number): string {
  return Number.isInteger(amount) ? aud.format(amount) : audCents.format(amount)
}

export function priceRangeLabel({ priceMin, priceMax }: Pick<StoreQuery, 'priceMin' | 'priceMax'>): string | undefined {
  const cents = priceMax === undefined ? undefined : Math.round(priceMax * 100)
  const below = cents !== undefined && cents % 100 === 99
  const top = cents === undefined ? undefined : money((below ? cents + 1 : cents) / 100)
  if (priceMin !== undefined && top) return `${money(priceMin)}–${top}`
  if (priceMin !== undefined) return `${money(priceMin)}+`
  if (top) return `${below ? 'Under' : 'Up to'} ${top}`
  return undefined
}

function isOneOf<T extends string>(value: string, values: readonly T[]): value is T {
  return values.includes(value as T)
}

export function parseStoreQuery(params: StoreSearchParams): StoreQuery {
  const rawPage = Number(firstValue(params.page))
  const rawSort = firstValue(params.sort)

  return {
    search: firstValue(params.search).trim().slice(0, 80),
    category: listValue(params.category, STORE_CATEGORIES),
    stone: listValue(params.stone, STORE_STONES),
    origin: listValue(params.origin, STORE_ORIGINS),
    carat: listValue(params.carat, STORE_CARAT_RANGES),
    metal: listValue(params.metal, STORE_METALS),
    size: listValue(params.size, STORE_RING_SIZES),
    ...priceRange(params.price_min, params.price_max),
    availability: firstValue(params.availability) === 'all' ? 'all' : 'available',
    sort: isOneOf(rawSort, STORE_SORTS) ? rawSort : 'featured',
    page: Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1,
  }
}

export const EMPTY_STORE_QUERY: StoreQuery = parseStoreQuery({})

export function storeQueryParams(query: StoreQuery, page = query.page): URLSearchParams {
  const params = new URLSearchParams()

  if (query.search) params.set('search', query.search)
  for (const facet of STORE_FACETS) {
    if (query[facet].length > 0) params.set(facet, query[facet].join(','))
  }
  if (query.priceMin !== undefined) params.set('price_min', String(query.priceMin))
  if (query.priceMax !== undefined) params.set('price_max', String(query.priceMax))
  if (query.availability === 'all') params.set('availability', 'all')
  if (query.sort !== 'featured') params.set('sort', query.sort)
  if (page > 1) params.set('page', String(page))

  return params
}

export function storeFilterDetail(query: StoreQuery): Record<string, string> {
  const detail: Record<string, string> = {}
  for (const facet of STORE_FACETS) {
    if (query[facet].length > 0) detail[facet] = query[facet].join(',')
  }
  if (query.priceMin !== undefined || query.priceMax !== undefined) {
    detail.price = `${query.priceMin ?? ''}-${query.priceMax ?? ''}`
  }
  if (query.availability === 'all') detail.availability = 'all'
  if (query.sort !== 'featured') detail.sort = query.sort
  return detail
}

export function storeUrl(query: StoreQuery, page = query.page): string {
  const search = storeQueryParams(query, page).toString().replace(/%2C/g, ',')
  return search ? `/store?${search}` : '/store'
}

export function toggleFacetValue(query: StoreQuery, facet: StoreFacet, value: string): StoreQuery {
  const current = query[facet]
  const next = current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value]
  return { ...query, [facet]: STORE_FACET_OPTIONS[facet].map(([option]) => option).filter((option) => next.includes(option)), page: 1 }
}

export function hasPriceRange(query: StoreQuery): boolean {
  return query.priceMin !== undefined || query.priceMax !== undefined
}

export function activeFilterCount(query: StoreQuery): number {
  return (
    STORE_FACETS.reduce((total, facet) => total + query[facet].length, 0) +
    (hasPriceRange(query) ? 1 : 0) +
    (query.availability === 'all' ? 1 : 0)
  )
}

export interface StoreListing {
  id: string
  name: string
  sku?: string
  category?: string
  stoneType?: string
  stoneOrigin?: string
  material?: string
  ringSize?: string
  price: number
  stock: number
  reserved?: boolean
  featured: boolean
  createdAt: string
  carats?: number
}

function facetValue(item: StoreListing, facet: StoreFacet): string | undefined {
  switch (facet) {
    case 'category':
      return item.category
    case 'stone':
      return item.stoneType
    case 'origin':
      return item.stoneOrigin
    case 'carat':
      return item.carats === undefined ? undefined : caratRangeOf(item.carats)
    case 'metal':
      return item.material === 'none' ? undefined : item.material
    case 'size':
      return item.ringSize?.trim()
  }
}

function inScope(item: StoreListing, query: StoreQuery): boolean {
  if (query.availability === 'available' && item.stock <= 0 && !item.reserved) return false
  if (query.priceMin !== undefined && item.price < query.priceMin) return false
  if (query.priceMax !== undefined && item.price > query.priceMax) return false
  if (!query.search) return true
  const term = query.search.toLowerCase()
  return item.name.toLowerCase().includes(term) || Boolean(item.sku?.toLowerCase().includes(term))
}

function matchesFacets(item: StoreListing, query: StoreQuery, except?: StoreFacet): boolean {
  return STORE_FACETS.every((facet) => {
    if (facet === except || query[facet].length === 0) return true
    const value = facetValue(item, facet)
    return value !== undefined && query[facet].includes(value)
  })
}

const byNewest = (a: StoreListing, b: StoreListing) => b.createdAt.localeCompare(a.createdAt)
const byFeatured = (a: StoreListing, b: StoreListing) => Number(b.featured) - Number(a.featured) || byNewest(a, b)

const SORTERS: Record<StoreSort, (a: StoreListing, b: StoreListing) => number> = {
  featured: byFeatured,
  newest: byNewest,
  'price-low': (a, b) => a.price - b.price || byFeatured(a, b),
  'price-high': (a, b) => b.price - a.price || byFeatured(a, b),
  'carat-high': (a, b) => (b.carats ?? -1) - (a.carats ?? -1) || byFeatured(a, b),
}

export function findStoreListings(items: StoreListing[], query: StoreQuery): StoreListing[] {
  return items
    .filter((item) => inScope(item, query) && matchesFacets(item, query))
    .sort(SORTERS[query.sort])
}

export type StoreFacetCounts = Record<StoreFacet, Record<string, number>>

export function countStoreFacets(items: StoreListing[], query: StoreQuery): StoreFacetCounts {
  const counts: StoreFacetCounts = { category: {}, stone: {}, origin: {}, carat: {}, metal: {}, size: {} }
  for (const item of items) {
    if (!inScope(item, query)) continue
    for (const facet of STORE_FACETS) {
      const value = facetValue(item, facet)
      if (value === undefined || !matchesFacets(item, query, facet)) continue
      counts[facet][value] = (counts[facet][value] ?? 0) + 1
    }
  }
  return counts
}

export function countPriceBands(items: StoreListing[], query: StoreQuery): number[] {
  return STORE_PRICE_BANDS.map((band) => {
    const banded = { ...query, ...band }
    return items.filter((item) => inScope(item, banded) && matchesFacets(item, banded)).length
  })
}

export interface StoreLanding {
  heading: string
  title: string
  intro: string
}

const DELIVERY = 'Priced in AUD with tracked delivery.'

export const STORE_LANDINGS: Partial<Record<'category' | 'stone' | 'origin', Record<string, StoreLanding>>> = {
  category: {
    'opal-rings': {
      heading: 'Opal rings',
      title: 'Australian Opal Rings',
      intro: 'Rings set with Australian opal. Each listing shows the stone type, origin, metal and ring size.',
    },
    'opal-earrings': {
      heading: 'Opal earrings',
      title: 'Australian Opal Earrings',
      intro: 'Earrings set with Australian opal, with the stone type and origin listed for every pair.',
    },
    'raw-opals': {
      heading: 'Loose opals',
      title: 'Loose Australian Opals for Sale',
      intro: 'Loose Australian opals for setting, jewellery making and collecting, with the carat weight and known origin on each listing.',
    },
  },
  stone: {
    'black-opal': {
      heading: 'Black opal',
      title: 'Black Opal for Sale',
      intro: 'Black opal has a dark body tone that makes its play of colour stand out. It is the opal Lightning Ridge is best known for.',
    },
    'white-opal': {
      heading: 'White opal',
      title: 'White Opal for Sale',
      intro: 'White opal has a light, milky body tone. It is the most common precious opal and is mined mainly in South Australia.',
    },
    'crystal-opal': {
      heading: 'Crystal opal',
      title: 'Crystal Opal for Sale',
      intro: 'Crystal opal is transparent to translucent, so its play of colour shows from deep inside the stone.',
    },
    'boulder-opal': {
      heading: 'Boulder opal',
      title: 'Boulder Opal for Sale',
      intro: 'Boulder opal forms in ironstone in western Queensland and is usually cut with the host rock left on the back.',
    },
    'matrix-opal': {
      heading: 'Matrix opal',
      title: 'Matrix Opal for Sale',
      intro: 'Matrix opal has precious opal spread through its host rock rather than in a single seam.',
    },
    'opal-doublet': {
      heading: 'Opal doublets',
      title: 'Opal Doublets for Sale',
      intro: 'A doublet is a thin slice of precious opal bonded to a dark backing, giving strong colour for less than solid opal.',
    },
    'opal-triplet': {
      heading: 'Opal triplets',
      title: 'Opal Triplets for Sale',
      intro: 'A triplet is a thin slice of precious opal with a dark backing and a clear protective cap.',
    },
  },
  origin: {
    'lightning-ridge': {
      heading: 'Lightning Ridge opal',
      title: 'Lightning Ridge Opal for Sale',
      intro: 'Opal from Lightning Ridge in New South Wales, the field best known for black opal.',
    },
    'coober-pedy': {
      heading: 'Coober Pedy opal',
      title: 'Coober Pedy Opal for Sale',
      intro: 'Opal from Coober Pedy in South Australia, one of the world’s largest opal fields, known for white and crystal opal.',
    },
    mintabie: {
      heading: 'Mintabie opal',
      title: 'Mintabie Opal for Sale',
      intro: 'Opal from Mintabie in South Australia, a field known for dark and crystal opal.',
    },
    queensland: {
      heading: 'Queensland opal',
      title: 'Queensland Boulder Opal for Sale',
      intro: 'Opal from the Queensland fields, where boulder opal forms in ironstone.',
    },
    andamooka: {
      heading: 'Andamooka opal',
      title: 'Andamooka Opal for Sale',
      intro: 'Opal from Andamooka in South Australia, a field known for its matrix opal.',
    },
  },
}

export function storeLanding(query: StoreQuery): StoreLanding | undefined {
  for (const facet of ['category', 'stone', 'origin'] as const) {
    const [value] = query[facet]
    const landing = value === undefined ? undefined : STORE_LANDINGS[facet]?.[value]
    if (landing && storeUrl(query) === storeUrl({ ...EMPTY_STORE_QUERY, [facet]: [value] })) return landing
  }
  return undefined
}

export function storeLandingUrl(facet: 'category' | 'stone' | 'origin', value: string | null | undefined): string | undefined {
  return value && STORE_LANDINGS[facet]?.[value] ? storeUrl({ ...EMPTY_STORE_QUERY, [facet]: [value] }) : undefined
}

export function storeLandingPages(): { facet: 'category' | 'stone' | 'origin'; value: string; url: string }[] {
  return (['category', 'stone', 'origin'] as const).flatMap((facet) =>
    Object.keys(STORE_LANDINGS[facet] ?? {}).map((value) => ({
      facet,
      value,
      url: storeUrl({ ...EMPTY_STORE_QUERY, [facet]: [value] }),
    }))
  )
}

export function storeMetadata(query: StoreQuery): Metadata {
  const landing = storeLanding(query)
  if (landing) {
    return {
      title: `${landing.title} | The Good Opal Co`,
      description: `${landing.intro} ${DELIVERY}`,
      alternates: { canonical: storeUrl(query) },
    }
  }
  const plain = storeUrl(query) === '/store'

  return {
    title: 'Shop Australian Opals | The Good Opal Co',
    description:
      'Browse one-of-a-kind Australian opals, finished jewellery, loose stones, and pieces for gifting. Every listing includes its known origin and details.',
    alternates: { canonical: '/store' },
    robots: plain ? undefined : { index: false, follow: true },
  }
}
