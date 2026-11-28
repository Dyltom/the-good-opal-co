import { describe, expect, it, vi } from 'vitest'
import { groupRecentErrors } from '../error-alerts'

vi.mock('@/lib/payload', () => ({ getPayload: vi.fn() }))

const NOW = new Date('2099-06-01T00:10:00Z')

describe('groupRecentErrors', () => {
  it('groups only errors from the last 10 minutes by kind, message, path and reference', () => {
    const claude = { kind: 'claude', message: 'HTTP 400: Parse error', reference: 'tools/call update_product (protocol 2025-06-18)' }
    const groups = groupRecentErrors(
      [
        { name: 'server_error', path: '/api/mcp', occurredAt: '2099-06-01T00:02:00Z', detail: claude },
        { name: 'server_error', path: '/api/mcp', occurredAt: '2099-06-01T00:09:00Z', detail: claude },
        { name: 'server_error', path: '/api/mcp', occurredAt: '2099-06-01T00:05:00Z', detail: { ...claude, reference: 'initialize (protocol none)' } },
        { name: 'js_error', path: '/store', occurredAt: '2099-06-01T00:08:00Z', detail: { message: 'x is undefined' } },
        { name: 'server_error', path: '/api/mcp', occurredAt: '2099-05-31T23:59:59Z', detail: claude },
        { name: 'claude_request', path: '/api/mcp', occurredAt: '2099-06-01T00:09:00Z', detail: { status: 400 } },
      ],
      NOW
    )

    expect(groups).toEqual([
      { ...claude, path: '/api/mcp', count: 2, firstSeen: '2099-06-01T00:02:00Z', lastSeen: '2099-06-01T00:09:00Z' },
      { kind: 'js_error', message: 'x is undefined', path: '/store', reference: '', count: 1, firstSeen: '2099-06-01T00:08:00Z', lastSeen: '2099-06-01T00:08:00Z' },
      { ...claude, reference: 'initialize (protocol none)', path: '/api/mcp', count: 1, firstSeen: '2099-06-01T00:05:00Z', lastSeen: '2099-06-01T00:05:00Z' },
    ])
  })
})
