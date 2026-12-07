import { isGoogleClickId, parseAdClickId } from './click-id'

export const SERVER_PURCHASE_CONVERSION_NAME = 'Purchase (server)'
const CONVERSION_TIME_ZONE = 'Australia/Sydney'
export const CONVERSION_LOOKBACK_DAYS = 90
export const CONVERTED_ORDER_STATUSES = ['processing', 'shipped', 'delivered'] as const

export interface ConversionOrder {
  status?: string | null
  adClickId?: string | null
  paidAt?: string | null
  total: number
  currency?: string | null
  stripeRefundedAmount?: number | null
}

const HEADER = [
  'Google Click ID',
  'GBRAID',
  'WBRAID',
  'Conversion Name',
  'Conversion Time',
  'Conversion Value',
  'Conversion Currency',
]

const sydneyTime = new Intl.DateTimeFormat('en-CA', {
  timeZone: CONVERSION_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZoneName: 'longOffset',
})

export function formatConversionTime(date: Date): string {
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    sydneyTime.formatToParts(date).find((entry) => entry.type === type)?.value ?? ''
  const offset = part('timeZoneName').replace('GMT', '') || '+00:00'
  return `${part('year')}-${part('month')}-${part('day')} ${part('hour')}:${part('minute')}:${part('second')}${offset}`
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function isConverted(status: string | null | undefined): boolean {
  return CONVERTED_ORDER_STATUSES.some((converted) => converted === status)
}

export function conversionRows(orders: readonly ConversionOrder[], now: Date): string[][] {
  const cutoff = now.getTime() - CONVERSION_LOOKBACK_DAYS * 24 * 60 * 60 * 1000
  return orders.flatMap((order) => {
    const click = parseAdClickId(order.adClickId)
    const paidAt = order.paidAt ? new Date(order.paidAt) : null
    if (!click || !isGoogleClickId(click) || !paidAt || Number.isNaN(paidAt.getTime()) || !isConverted(order.status)) return []
    if (paidAt.getTime() < cutoff || paidAt.getTime() > now.getTime()) return []
    const valueCents = Math.round(order.total * 100) - (order.stripeRefundedAmount ?? 0)
    if (valueCents <= 0) return []
    return [
      [
        click.type === 'gclid' ? click.id : '',
        click.type === 'gbraid' ? click.id : '',
        click.type === 'wbraid' ? click.id : '',
        SERVER_PURCHASE_CONVERSION_NAME,
        formatConversionTime(paidAt),
        (valueCents / 100).toFixed(2),
        (order.currency || 'AUD').toUpperCase(),
      ],
    ]
  })
}

export function buildConversionsCsv(orders: readonly ConversionOrder[], now: Date): string {
  return [HEADER, ...conversionRows(orders, now)]
    .map((line) => line.map(csvCell).join(','))
    .join('\r\n')
    .concat('\r\n')
}
