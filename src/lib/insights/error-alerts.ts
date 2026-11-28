import { Resend } from 'resend'
import { getPayload } from '@/lib/payload'
import type { InsightEvent } from '@/types/payload-types'

export const ALERT_WINDOW_MS = 10 * 60 * 1000
const ALERTED_EVENTS = ['server_error', 'js_error', 'checkout_error']

type AlertSource = Pick<InsightEvent, 'name' | 'path' | 'occurredAt' | 'detail'>

export interface ErrorGroup {
  kind: string
  message: string
  path: string
  reference: string
  count: number
  firstSeen: string
  lastSeen: string
}

export interface ErrorAlertSummary {
  errors: number
  groups: number
  sent: boolean
  skipped?: string
}

function detailText(detail: unknown, key: string): string {
  if (!detail || typeof detail !== 'object') return ''
  const value = (detail as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : ''
}

export function groupRecentErrors(events: AlertSource[], now: Date): ErrorGroup[] {
  const since = now.getTime() - ALERT_WINDOW_MS
  const groups = new Map<string, ErrorGroup>()
  for (const event of events) {
    const at = new Date(event.occurredAt).getTime()
    if (!ALERTED_EVENTS.includes(event.name) || at < since || at > now.getTime()) continue
    const kind = detailText(event.detail, 'kind') || event.name
    const message = detailText(event.detail, 'message') || 'No message'
    const reference = detailText(event.detail, 'reference')
    const key = JSON.stringify([kind, message, event.path, reference])
    const group = groups.get(key)
    if (!group) {
      groups.set(key, { kind, message, path: event.path, reference, count: 1, firstSeen: event.occurredAt, lastSeen: event.occurredAt })
      continue
    }
    group.count += 1
    if (event.occurredAt < group.firstSeen) group.firstSeen = event.occurredAt
    if (event.occurredAt > group.lastSeen) group.lastSeen = event.occurredAt
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || b.lastSeen.localeCompare(a.lastSeen))
}

function alertText(groups: ErrorGroup[], insightsUrl: string): string {
  const total = groups.reduce((sum, group) => sum + group.count, 0)
  const lines = groups.map((group) =>
    [
      `${group.count}x ${group.kind} on ${group.path}`,
      `  ${group.message}`,
      group.reference ? `  Reference: ${group.reference}` : '',
      `  First ${group.firstSeen}, last ${group.lastSeen}`,
    ]
      .filter(Boolean)
      .join('\n')
  )
  return `${total} error${total === 1 ? '' : 's'} in the last 10 minutes.\n\n${lines.join('\n\n')}\n\nInsights: ${insightsUrl}\n`
}

export async function sendErrorAlerts(now = new Date()): Promise<ErrorAlertSummary> {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'insight-events',
    where: {
      and: [
        { name: { in: ALERTED_EVENTS } },
        { occurredAt: { greater_than_equal: new Date(now.getTime() - ALERT_WINDOW_MS).toISOString() } },
      ],
    },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  })
  const groups = groupRecentErrors(docs, now)
  const errors = groups.reduce((sum, group) => sum + group.count, 0)
  if (groups.length === 0) return { errors, groups: 0, sent: false }
  const to = process.env['ALERT_EMAIL']?.trim()
  if (!to) return { errors, groups: groups.length, sent: false, skipped: 'ALERT_EMAIL is not set' }
  const baseUrl = (process.env['NEXT_PUBLIC_APP_URL'] ?? '').trim().replace(/\/$/, '')
  const resend = new Resend(process.env['RESEND_API_KEY'] ?? '')
  const result = await resend.emails.send({
    from: process.env['EMAIL_FROM'] ?? '',
    to,
    subject: `Good Opal: ${errors} error${errors === 1 ? '' : 's'} in the last 10 minutes`,
    text: alertText(groups, `${baseUrl}/admin/insights?days=7`),
  })
  if (result.error) {
    payload.logger.error({ msg: 'Error alert email failed', error: result.error.message })
    return { errors, groups: groups.length, sent: false, skipped: result.error.message }
  }
  return { errors, groups: groups.length, sent: true }
}
