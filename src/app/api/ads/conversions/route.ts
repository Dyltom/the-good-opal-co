import { timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload'
import {
  buildConversionsCsv,
  CONVERSION_LOOKBACK_DAYS,
  CONVERTED_ORDER_STATUSES,
} from '@/lib/ads/conversions-feed'

export const dynamic = 'force-dynamic'

function sameSecret(expected: string, actual: string): boolean {
  const left = Buffer.from(expected)
  const right = Buffer.from(actual)
  return left.length === right.length && timingSafeEqual(left, right)
}

function authorized(request: NextRequest): boolean {
  const user = process.env.ADS_CONVERSIONS_USER?.trim()
  const password = process.env.ADS_CONVERSIONS_PASSWORD?.trim()
  const supplied = request.headers.get('authorization')
  if (!user || !password || !supplied) return false
  return sameSecret(`Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`, supplied)
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return new NextResponse('Unauthorized', {
      status: 401,
      headers: { 'WWW-Authenticate': 'Basic realm="ads-conversions", charset="UTF-8"' },
    })
  }
  const now = new Date()
  const since = new Date(now.getTime() - CONVERSION_LOOKBACK_DAYS * 24 * 60 * 60 * 1000)
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      and: [
        { adClickId: { exists: true } },
        { paidAt: { greater_than_equal: since.toISOString() } },
        { status: { in: [...CONVERTED_ORDER_STATUSES] } },
      ],
    },
    pagination: false,
    depth: 0,
    select: { status: true, adClickId: true, paidAt: true, total: true, currency: true, stripeRefundedAmount: true },
  })
  return new NextResponse(buildConversionsCsv(docs, now), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}
