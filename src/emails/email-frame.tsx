import type { CSSProperties, ReactNode } from 'react'
import { formatCurrency } from '@/lib/utils'

export const emailColors = {
  page: '#f5f2ec',
  plinth: '#ebe6dd',
  ink: '#1c1813',
  muted: '#544c42',
  rule: '#ddd6ca',
  strongRule: '#c9c0b2',
  alert: '#a8321f',
} as const

const darkColors = {
  page: '#17140f',
  plinth: '#231f19',
  ink: '#f1ece4',
  muted: '#c3b9ab',
  rule: '#3b352c',
  alert: '#f0a08f',
} as const

export const emailSans = "'Schibsted Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif"
export const emailSerif = "'Bodoni Moda', Didot, 'Bodoni 72', Georgia, 'Times New Roman', serif"
export const emailMono = "Menlo, Consolas, 'Courier New', monospace"

const darkModeDeclarations = [
  ['.gop-page', `background-color: ${darkColors.page}`],
  ['.gop-plinth', `background-color: ${darkColors.plinth}`],
  ['.gop-ink', `color: ${darkColors.ink}`],
  ['.gop-muted', `color: ${darkColors.muted}`],
  ['.gop-rule', `border-color: ${darkColors.rule}`],
  ['.gop-step-on', `border-color: ${darkColors.ink}`],
  ['.gop-alert', `border-color: ${darkColors.alert} !important; color: ${darkColors.alert}`],
  ['.gop-btn', `background-color: ${darkColors.ink}`],
  ['.gop-btn a', `color: ${darkColors.page}`],
] as const

function darkModeRules(scopes: readonly string[]): string {
  return darkModeDeclarations
    .map(([selector, declaration]) => `  ${scopes.map((scope) => `${scope}${selector}`).join(', ')} { ${declaration} !important; }`)
    .join('\n')
}

const fontsHref = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital@0;1&family=Schibsted+Grotesk:wght@400;500;600&display=swap'

const frameCss = `
:root { color-scheme: light dark; supported-color-schemes: light dark; }
body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; }
img { border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
a { text-decoration-thickness: 1px; text-underline-offset: 2px; }
@media only screen and (max-width: 480px) {
  .gop-pad { padding-left: 20px !important; padding-right: 20px !important; }
  .gop-h1 { font-size: 27px !important; }
  .gop-photo { width: 96px !important; }
  .gop-hero { width: 220px !important; }
  .gop-voucher-photo { width: 112px !important; }
  .gop-voucher-text { padding: 18px 16px !important; }
  .gop-voucher-amount { font-size: 34px !important; }
}
@media (prefers-color-scheme: dark) {
${darkModeRules([''])}
}
${darkModeRules(['[data-ogsc] ', '[data-ogsb] '])}
`

const table = { border: 0, cellPadding: 0, cellSpacing: 0, role: 'presentation' } as const

export function firstNameOf(name: string | null | undefined): string {
  return name?.trim().split(/\s+/)[0] ?? ''
}

export function absoluteUrl(baseUrl: string, path: string | null | undefined): string | undefined {
  if (!path) return undefined
  if (/^https?:\/\//.test(path)) return path
  return baseUrl ? `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}` : undefined
}

export function formatEmailDate(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Australia/Sydney',
  })
}

export function aud(amount: number): string {
  return formatCurrency(amount, 'AUD')
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <h1
      className="gop-ink gop-h1"
      style={{ color: emailColors.ink, fontFamily: emailSerif, fontSize: '32px', fontWeight: 400, lineHeight: 1.15, margin: '0 0 18px' }}
    >
      {children}
    </h1>
  )
}

export function Subheading({ children }: { children: ReactNode }) {
  return (
    <h2
      className="gop-ink"
      style={{ color: emailColors.ink, fontFamily: emailSerif, fontSize: '21px', fontWeight: 400, lineHeight: 1.3, margin: '36px 0 12px' }}
    >
      {children}
    </h2>
  )
}

export function Text({ children, small, style }: { children: ReactNode; small?: boolean; style?: CSSProperties }) {
  return (
    <p
      className={small ? 'gop-muted' : 'gop-ink'}
      style={{
        color: small ? emailColors.muted : emailColors.ink,
        fontFamily: emailSans,
        fontSize: small ? '14px' : '16px',
        lineHeight: small ? 1.55 : 1.6,
        margin: '0 0 16px',
        ...style,
      }}
    >
      {children}
    </p>
  )
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="gop-ink" style={{ color: emailColors.ink, textDecoration: 'underline' }}>
      {children}
    </a>
  )
}

export function EmailButton({ href, children, label }: { href: string; children: ReactNode; label?: string }) {
  return (
    <table {...table} style={{ margin: '28px 0' }}>
      <tbody>
        <tr>
          <td className="gop-btn" align="center" style={{ backgroundColor: emailColors.ink, borderRadius: '2px', padding: '14px 28px' }}>
            <a
              href={href}
              aria-label={label}
              style={{
                color: emailColors.page,
                display: 'block',
                fontFamily: emailSans,
                fontSize: '16px',
                fontWeight: 500,
                lineHeight: '20px',
                textDecoration: 'none',
              }}
            >
              {children}
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export function LinkFallback({ href }: { href: string }) {
  return (
    <Text small style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
      If the button does not work, copy this link into your browser: <TextLink href={href}>{href}</TextLink>
    </Text>
  )
}

export function Rule({ spacing = 28 }: { spacing?: number }) {
  return (
    <table {...table} width="100%">
      <tbody>
        <tr>
          <td style={{ padding: `${spacing}px 0` }}>
            <table {...table} width="100%">
              <tbody>
                <tr>
                  <td className="gop-rule" style={{ borderTop: `1px solid ${emailColors.rule}`, fontSize: 0, height: 0, lineHeight: 0 }}>&nbsp;</td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export function Facts({ rows }: { rows: (readonly [string, ReactNode] | null | false | undefined)[] }) {
  const shown = rows.filter((row): row is readonly [string, ReactNode] => Boolean(row))
  return (
    <table {...table} width="100%" style={{ margin: '0 0 8px' }}>
      <tbody>
        {shown.map(([label, value], index) => {
          const edge = { borderTop: index === 0 ? `1px solid ${emailColors.rule}` : 'none', borderBottom: `1px solid ${emailColors.rule}` }
          return (
            <tr key={label}>
              <td
                className="gop-muted gop-rule"
                style={{ ...edge, color: emailColors.muted, fontFamily: emailSans, fontSize: '14px', lineHeight: 1.5, padding: '11px 12px 11px 0', verticalAlign: 'top', whiteSpace: 'nowrap' }}
              >
                {label}
              </td>
              <td
                className="gop-ink gop-rule"
                align="right"
                style={{ ...edge, color: emailColors.ink, fontFamily: emailSans, fontSize: '15px', lineHeight: 1.5, overflowWrap: 'anywhere', padding: '11px 0', textAlign: 'right', verticalAlign: 'top', wordBreak: 'break-word' }}
              >
                {value}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export interface EmailPiece {
  name: string
  image?: string | null | undefined
  href?: string | undefined
  quantity?: number | undefined
  price?: number | undefined
  note?: string | undefined
}

export function PieceList({ pieces, baseUrl }: { pieces: EmailPiece[]; baseUrl: string }) {
  return (
    <table {...table} width="100%" style={{ margin: '8px 0 4px' }}>
      <tbody>
        {pieces.map((piece, index) => {
          const image = absoluteUrl(baseUrl, piece.image)
          const quantity = piece.quantity ?? 1
          const photo = image ? (
            <img
              className="gop-photo gop-plinth"
              src={image}
              alt={piece.name}
              width="112"
              style={{ backgroundColor: emailColors.plinth, display: 'block', height: 'auto', width: '112px' }}
            />
          ) : null
          const name = (
            <span className="gop-ink" style={{ color: emailColors.ink, fontFamily: emailSerif, fontSize: '19px', fontStyle: 'italic', lineHeight: 1.3, textDecoration: 'none' }}>
              {piece.name}
            </span>
          )
          return (
            <tr key={`${piece.name}-${index}`}>
              <td
                className="gop-rule"
                width="112"
                style={{ borderTop: index === 0 ? 'none' : `1px solid ${emailColors.rule}`, padding: index === 0 ? '0 18px 20px 0' : '20px 18px 20px 0', verticalAlign: 'top', width: '112px' }}
              >
                {photo && piece.href ? <a href={piece.href}>{photo}</a> : photo}
              </td>
              <td
                className="gop-rule"
                style={{ borderTop: index === 0 ? 'none' : `1px solid ${emailColors.rule}`, padding: index === 0 ? '0 0 20px' : '20px 0', verticalAlign: 'top' }}
              >
                <p style={{ margin: '0 0 6px' }}>
                  {piece.href ? (
                    <a href={piece.href} className="gop-ink" style={{ color: emailColors.ink, textDecoration: 'none' }}>
                      {name}
                    </a>
                  ) : (
                    name
                  )}
                </p>
                {piece.price !== undefined ? (
                  <p className="gop-ink" style={{ color: emailColors.ink, fontFamily: emailSans, fontSize: '15px', lineHeight: 1.5, margin: 0 }}>
                    {aud(piece.price * quantity)}
                  </p>
                ) : null}
                {quantity > 1 ? (
                  <p className="gop-muted" style={{ color: emailColors.muted, fontFamily: emailSans, fontSize: '14px', lineHeight: 1.5, margin: '2px 0 0' }}>
                    Quantity {quantity}
                    {piece.price !== undefined ? ` · ${aud(piece.price)} each` : ''}
                  </p>
                ) : null}
                {piece.note ? (
                  <p className="gop-muted" style={{ color: emailColors.muted, fontFamily: emailSans, fontSize: '14px', lineHeight: 1.5, margin: '2px 0 0' }}>
                    {piece.note}
                  </p>
                ) : null}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function HeroPiece({ piece, baseUrl }: { piece: EmailPiece | undefined; baseUrl: string }) {
  const image = absoluteUrl(baseUrl, piece?.image)
  if (!piece || !image) return null
  const photo = (
    <img
      className="gop-hero"
      src={image}
      alt={piece.name}
      width="260"
      style={{ display: 'block', height: 'auto', margin: '0 auto', width: '260px' }}
    />
  )
  return (
    <table {...table} width="100%" style={{ margin: '4px 0 32px' }}>
      <tbody>
        <tr>
          <td align="center">
            {piece.href ? <a href={piece.href}>{photo}</a> : photo}
            <p
              className="gop-muted"
              style={{ color: emailColors.muted, fontFamily: emailSerif, fontSize: '16px', fontStyle: 'italic', lineHeight: 1.4, margin: '14px 0 0', textAlign: 'center' }}
            >
              {piece.name}
            </p>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

const orderSteps = ['Ordered', 'Packed', 'Shipped', 'Delivered'] as const

export type OrderStep = (typeof orderSteps)[number]

export function OrderProgress({ current }: { current: OrderStep }) {
  const reached = orderSteps.indexOf(current)
  return (
    <table {...table} width="100%" style={{ margin: '28px 0 36px' }}>
      <tbody>
        <tr>
          {orderSteps.map((step, index) => {
            const done = index <= reached
            return (
              <td
                key={step}
                className={done ? 'gop-step-on' : 'gop-rule'}
                width="25%"
                style={{ borderTop: `2px solid ${done ? emailColors.ink : emailColors.rule}`, padding: '10px 0 0', verticalAlign: 'top', width: '25%' }}
              >
                <span
                  className={index === reached ? 'gop-ink' : 'gop-muted'}
                  style={{
                    color: index === reached ? emailColors.ink : emailColors.muted,
                    fontFamily: emailSans,
                    fontSize: '11px',
                    fontWeight: index === reached ? 600 : 400,
                    letterSpacing: '0.08em',
                    lineHeight: 1.4,
                    textTransform: 'uppercase',
                  }}
                >
                  {step}
                </span>
              </td>
            )
          })}
        </tr>
      </tbody>
    </table>
  )
}

export function Totals({ rows, total }: { rows: (readonly [string, string] | null | false | undefined)[]; total: readonly [string, string] }) {
  const shown = rows.filter((row): row is readonly [string, string] => Boolean(row))
  const cell = { color: emailColors.muted, fontFamily: emailSans, fontSize: '15px', lineHeight: 1.5, padding: '5px 0' } as const
  const strong = { borderTop: `1px solid ${emailColors.strongRule}`, color: emailColors.ink, fontFamily: emailSerif, fontSize: '21px', lineHeight: 1.3, padding: '14px 0 0' } as const
  return (
    <table {...table} width="100%" className="gop-rule" style={{ borderTop: `1px solid ${emailColors.rule}`, margin: '0 0 8px', paddingTop: '14px' }}>
      <tbody>
        {shown.map(([label, amount]) => (
          <tr key={label}>
            <td className="gop-muted" style={cell}>{label}</td>
            <td className="gop-muted" align="right" style={{ ...cell, textAlign: 'right', whiteSpace: 'nowrap' }}>{amount}</td>
          </tr>
        ))}
        <tr>
          <td className="gop-ink gop-rule" style={strong}>{total[0]}</td>
          <td className="gop-ink gop-rule" align="right" style={{ ...strong, textAlign: 'right', whiteSpace: 'nowrap' }}>{total[1]}</td>
        </tr>
      </tbody>
    </table>
  )
}

export interface EmailAddress {
  line1: string
  line2?: string | null | undefined
  city: string
  state?: string | null | undefined
  postalCode?: string | null | undefined
  country: string
}

export function countryName(country: string): string {
  return /^[A-Za-z]{2}$/.test(country)
    ? (new Intl.DisplayNames(['en-AU'], { type: 'region' }).of(country.toUpperCase()) ?? country)
    : country
}

export function addressLines(address: EmailAddress): string[] {
  return [
    address.line1,
    address.line2 ?? '',
    [address.city, address.state, address.postalCode].filter(Boolean).join(' '),
    countryName(address.country),
  ].filter(Boolean)
}

export function Lines({ lines, small }: { lines: string[]; small?: boolean }) {
  return (
    <Text small={small ?? false}>
      {lines.map((line, index) => (
        <span key={`${line}-${index}`}>
          {index > 0 ? <br /> : null}
          {line}
        </span>
      ))}
    </Text>
  )
}

export function Quote({ children }: { children: ReactNode }) {
  return (
    <p
      className="gop-ink gop-rule"
      style={{
        borderLeft: `2px solid ${emailColors.strongRule}`,
        color: emailColors.ink,
        fontFamily: emailSerif,
        fontSize: '18px',
        fontStyle: 'italic',
        lineHeight: 1.5,
        margin: '0 0 20px',
        paddingLeft: '16px',
        whiteSpace: 'pre-line',
      }}
    >
      {children}
    </p>
  )
}

export function CodeBox({ label, code, children }: { label: string; code: string; children?: ReactNode }) {
  return (
    <table {...table} width="100%" style={{ margin: '24px 0' }}>
      <tbody>
        <tr>
          <td className="gop-rule" style={{ border: `1px solid ${emailColors.strongRule}`, borderRadius: '2px', padding: '20px 22px' }}>
            <p className="gop-muted" style={{ color: emailColors.muted, fontFamily: emailSans, fontSize: '14px', lineHeight: 1.5, margin: '0 0 6px' }}>{label}</p>
            <p className="gop-ink" style={{ color: emailColors.ink, fontFamily: emailMono, fontSize: '24px', fontWeight: 700, letterSpacing: '0.08em', lineHeight: 1.3, margin: children ? '0 0 10px' : 0, overflowWrap: 'anywhere' }}>
              {code}
            </p>
            {children ? (
              <p className="gop-muted" style={{ color: emailColors.muted, fontFamily: emailSans, fontSize: '14px', lineHeight: 1.55, margin: 0 }}>{children}</p>
            ) : null}
          </td>
        </tr>
      </tbody>
    </table>
  )
}

interface EmailFrameProps {
  preview: string
  baseUrl: string
  supportEmail: string
  footnote?: ReactNode
  forOwner?: boolean
  children: ReactNode
}

export function EmailFrame({ preview, baseUrl, supportEmail, footnote, forOwner = false, children }: EmailFrameProps) {
  const footerText = { color: emailColors.muted, fontFamily: emailSans, fontSize: '13px', lineHeight: 1.7, margin: '0 0 10px' } as const
  const footerLink = { color: emailColors.muted, textDecoration: 'underline' } as const
  const wordmark = (
    <span className="gop-ink" style={{ color: emailColors.ink, fontFamily: emailSerif, fontSize: '22px', lineHeight: 1.2, textDecoration: 'none' }}>
      The Good <i>Opal</i> Co
    </span>
  )

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="x-apple-disable-message-reformatting" />
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <link href={fontsHref} rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: frameCss }} />
      </head>
      <body className="gop-page" style={{ backgroundColor: emailColors.page, margin: 0, padding: 0 }}>
        <div style={{ color: emailColors.page, display: 'none', fontSize: '1px', lineHeight: '1px', maxHeight: 0, maxWidth: 0, opacity: 0, overflow: 'hidden' }}>
          {preview}
          {' ‌'.repeat(90)}
        </div>
        <table {...table} width="100%" className="gop-page" style={{ backgroundColor: emailColors.page }}>
          <tbody>
            <tr>
              <td align="center" style={{ padding: '0' }}>
                <table {...table} width="600" style={{ maxWidth: '600px', width: '100%' }}>
                  <tbody>
                    <tr>
                      <td className="gop-pad" style={{ padding: '32px 32px 0' }}>
                        <table {...table}>
                          <tbody>
                            <tr>
                              <td style={{ paddingRight: '14px', verticalAlign: 'middle' }}>
                                {baseUrl ? (
                                  <a href={baseUrl}>
                                    <img src={`${baseUrl}/logo.png`} alt="The Good Opal Co" width="52" height="52" style={{ borderRadius: '50%', display: 'block', height: '52px', width: '52px' }} />
                                  </a>
                                ) : null}
                              </td>
                              <td style={{ verticalAlign: 'middle' }}>
                                {baseUrl ? (
                                  <a href={baseUrl} style={{ textDecoration: 'none' }}>
                                    {wordmark}
                                  </a>
                                ) : (
                                  wordmark
                                )}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td className="gop-pad" style={{ padding: '0 32px' }}>
                        <Rule />
                      </td>
                    </tr>
                    <tr>
                      <td className="gop-pad gop-ink" style={{ color: emailColors.ink, fontFamily: emailSans, padding: '8px 32px 12px' }}>
                        {children}
                      </td>
                    </tr>
                    <tr>
                      <td className="gop-pad" style={{ padding: '0 32px 40px' }}>
                        <Rule spacing={24} />
                        {forOwner ? (
                          <p className="gop-muted" style={footerText}>Sent to you by goodopalco.com.</p>
                        ) : (
                          <>
                            {supportEmail ? (
                              <p className="gop-muted" style={footerText}>
                                Questions? Reply to this email or write to{' '}
                                <a href={`mailto:${supportEmail}`} className="gop-muted" style={footerLink}>
                                  {supportEmail}
                                </a>
                                .
                              </p>
                            ) : null}
                            {baseUrl ? (
                              <p className="gop-muted" style={footerText}>
                                <a href={`${baseUrl}/store`} className="gop-muted" style={footerLink}>Shop</a>
                                {'  ·  '}
                                <a href={`${baseUrl}/shipping`} className="gop-muted" style={footerLink}>Shipping</a>
                                {'  ·  '}
                                <a href={`${baseUrl}/returns`} className="gop-muted" style={footerLink}>Returns</a>
                                {'  ·  '}
                                <a href="https://www.instagram.com/goodopalco/" className="gop-muted" style={footerLink}>Instagram</a>
                              </p>
                            ) : null}
                            <p className="gop-muted" style={footerText}>The Good Opal Co · Australian opal that doesn&apos;t cost the earth</p>
                          </>
                        )}
                        {footnote ? (
                          <p className="gop-muted" style={{ ...footerText, margin: '16px 0 0' }}>
                            {footnote}
                          </p>
                        ) : null}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  )
}
