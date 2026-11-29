import type { CSSProperties, ReactNode } from 'react'
import { formatCurrency } from '@/lib/utils'

export const emailColors = {
  page: '#ffffff',
  plinth: '#ebe6dd',
  ink: '#1c1813',
  ink2: '#544c42',
  ink3: '#6f665b',
  rule: '#e4e3e3',
  strongRule: '#c9c8c6',
  accent: '#7a5c24',
  alert: '#a8321f',
  onInk: '#ffffff',
} as const

export const emailSans = 'Schibsted Grotesk, Helvetica Neue, Helvetica, Arial, sans-serif'
export const emailSerif = 'Bodoni Moda, Didot, Georgia, Times New Roman, serif'
export const emailMono = 'Menlo, Consolas, Courier New, monospace'

const lightLockDeclarations = [
  ['.gop-page', `background-color: ${emailColors.page}`],
  ['.gop-plinth', `background-color: ${emailColors.plinth}`],
  ['.gop-ink', `color: ${emailColors.ink}`],
  ['.gop-ink2', `color: ${emailColors.ink2}`],
  ['.gop-ink3', `color: ${emailColors.ink3}`],
  ['.gop-accent', `color: ${emailColors.accent}`],
  ['.gop-alert', `color: ${emailColors.alert}`],
  ['.gop-btn', `background-color: ${emailColors.ink}`],
  ['.gop-btn a', `color: ${emailColors.onInk}`],
] as const

const lightLockRules = lightLockDeclarations
  .map(([selector, declaration]) => `[data-ogsc] ${selector}, [data-ogsb] ${selector} { ${declaration} !important; }`)
  .join('\n')

const fontsHref = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital@0;1&family=Schibsted+Grotesk:wght@400;500;600&display=swap'

const frameCss = `
:root { color-scheme: light only; supported-color-schemes: light; }
body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; background-color: ${emailColors.page}; }
img { border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
a { text-decoration-thickness: 1px; text-underline-offset: 3px; }
h1, h2 { text-wrap: balance; }
u + .body .gop-gmail-screen { background: #000000; mix-blend-mode: screen; }
u + .body .gop-gmail-difference { background: #000000; mix-blend-mode: difference; }
@media only screen and (max-width: 480px) {
  .gop-pad { padding-left: 16px !important; padding-right: 16px !important; }
  .gop-h1 { font-size: 28px !important; }
  .gop-voucher-photo { width: 112px !important; padding-left: 16px !important; }
  .gop-voucher-text { padding: 18px 16px !important; }
  .gop-voucher-amount { font-size: 34px !important; }
  .gop-band-copy { padding: 28px 16px 36px !important; }
}
${lightLockRules}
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

const headingType = { fontFamily: emailSerif, fontWeight: 400, letterSpacing: '-0.01em' } as const

export function Heading({ children }: { children: ReactNode }) {
  return (
    <h1 className="gop-ink gop-h1" style={{ ...headingType, color: emailColors.ink, fontSize: '34px', lineHeight: 1.08, margin: '0 0 16px' }}>
      {children}
    </h1>
  )
}

export function Subheading({ children }: { children: ReactNode }) {
  return (
    <h2 className="gop-ink" style={{ ...headingType, color: emailColors.ink, fontSize: '20px', lineHeight: 1.25, margin: '36px 0 12px' }}>
      {children}
    </h2>
  )
}

export function Text({ children, small, style }: { children: ReactNode; small?: boolean; style?: CSSProperties }) {
  return (
    <p
      className={small ? 'gop-ink2' : 'gop-ink'}
      style={{
        color: small ? emailColors.ink2 : emailColors.ink,
        fontFamily: emailSans,
        fontSize: small ? '13.5px' : '15px',
        lineHeight: 1.55,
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
    <a href={href} className="gop-ink" style={{ color: emailColors.ink, textDecoration: 'underline', textDecorationColor: emailColors.accent }}>
      {children}
    </a>
  )
}

function InkLabel({ children }: { children: ReactNode }) {
  return (
    <span className="gop-gmail-screen">
      <span className="gop-gmail-difference">{children}</span>
    </span>
  )
}

export function EmailButton({ href, children, label }: { href: string; children: ReactNode; label?: string }) {
  return (
    <table {...table} style={{ margin: '28px 0' }}>
      <tbody>
        <tr>
          <td className="gop-btn" align="center" style={{ backgroundColor: emailColors.ink, border: `1px solid ${emailColors.ink}`, borderRadius: '2px', padding: '14px 22px' }}>
            <a
              href={href}
              aria-label={label}
              style={{
                color: emailColors.onInk,
                display: 'block',
                fontFamily: emailSans,
                fontSize: '15px',
                fontWeight: 500,
                lineHeight: '20px',
                textDecoration: 'none',
              }}
            >
              <InkLabel>{children}</InkLabel>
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

function Rule({ spacing = 28 }: { spacing?: number }) {
  return (
    <table {...table} width="100%">
      <tbody>
        <tr>
          <td style={{ padding: `${spacing}px 0` }}>
            <table {...table} width="100%">
              <tbody>
                <tr>
                  <td style={{ borderTop: `1px solid ${emailColors.rule}`, fontSize: 0, height: 0, lineHeight: 0 }}>&nbsp;</td>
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
                className="gop-ink3"
                style={{ ...edge, color: emailColors.ink3, fontFamily: emailSans, fontSize: '13.5px', lineHeight: 1.5, padding: '11px 12px 11px 0', verticalAlign: 'top', whiteSpace: 'nowrap' }}
              >
                {label}
              </td>
              <td
                className="gop-ink"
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
  meta?: string | undefined
  note?: string | undefined
}

function PlinthPhoto({ src, alt, width, href }: { src: string; alt: string; width: number; href?: string | undefined }) {
  const height = Math.round((width * 4) / 3)
  const photo = (
    <div className="gop-plinth" style={{ backgroundColor: emailColors.plinth, height: `${height}px`, overflow: 'hidden', width: `${width}px` }}>
      <img src={src} alt={alt} width={width} style={{ display: 'block', height: 'auto', width: `${width}px` }} />
    </div>
  )
  return href ? (
    <a href={href} style={{ display: 'block', textDecoration: 'none' }}>
      {photo}
    </a>
  ) : (
    photo
  )
}

const pieceThumb = 88

export function PieceList({ pieces, baseUrl }: { pieces: EmailPiece[]; baseUrl: string }) {
  const small = { color: emailColors.ink2, fontFamily: emailSans, fontSize: '12.5px', lineHeight: 1.45, margin: '4px 0 0' } as const
  return (
    <table {...table} width="100%" style={{ margin: '4px 0 4px' }}>
      <tbody>
        {pieces.map((piece, index) => {
          const image = absoluteUrl(baseUrl, piece.image)
          const quantity = piece.quantity ?? 1
          const edge = index === 0 ? 'none' : `1px solid ${emailColors.rule}`
          const padding = index === 0 ? '0 0 18px' : '18px 0'
          const name = (
            <span className="gop-ink" style={{ color: emailColors.ink, fontFamily: emailSerif, fontSize: '16px', fontStyle: 'italic', lineHeight: 1.3 }}>
              {piece.name}
            </span>
          )
          return (
            <tr key={`${piece.name}-${index}`}>
              {image ? (
                <td width={pieceThumb + 16} style={{ borderTop: edge, padding, verticalAlign: 'top', width: `${pieceThumb + 16}px` }}>
                  <PlinthPhoto src={image} alt={piece.name} width={pieceThumb} href={piece.href} />
                </td>
              ) : null}
              <td style={{ borderTop: edge, padding, verticalAlign: 'top' }}>
                <table {...table} width="100%">
                  <tbody>
                    <tr>
                      <td style={{ verticalAlign: 'top' }}>
                        {piece.href ? (
                          <a href={piece.href} className="gop-ink" style={{ color: emailColors.ink, textDecoration: 'none' }}>
                            {name}
                          </a>
                        ) : (
                          name
                        )}
                      </td>
                      {piece.price !== undefined ? (
                        <td
                          className="gop-ink"
                          align="right"
                          style={{ color: emailColors.ink, fontFamily: emailSans, fontSize: '15px', fontWeight: 500, lineHeight: 1.3, paddingLeft: '12px', textAlign: 'right', verticalAlign: 'top', whiteSpace: 'nowrap' }}
                        >
                          {aud(piece.price * quantity)}
                        </td>
                      ) : null}
                    </tr>
                  </tbody>
                </table>
                {piece.meta ? (
                  <p className="gop-ink2" style={small}>
                    {piece.meta}
                  </p>
                ) : null}
                {quantity > 1 ? (
                  <p className="gop-ink3" style={{ ...small, color: emailColors.ink3 }}>
                    Quantity {quantity}
                    {piece.price !== undefined ? ` · ${aud(piece.price)} each` : ''}
                  </p>
                ) : null}
                {piece.note ? (
                  <p className="gop-ink3" style={{ ...small, color: emailColors.ink3 }}>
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
  return (
    <table {...table} width="100%" style={{ margin: '0 0 32px' }}>
      <tbody>
        <tr>
          <td align="center">
            <table {...table}>
              <tbody>
                <tr>
                  <td>
                    <PlinthPhoto src={image} alt={piece.name} width={264} href={piece.href} />
                    <p
                      className="gop-ink"
                      style={{ color: emailColors.ink, fontFamily: emailSerif, fontSize: '16px', fontStyle: 'italic', lineHeight: 1.35, margin: '12px 0 0' }}
                    >
                      {piece.name}
                    </p>
                    {piece.meta ? (
                      <p className="gop-ink2" style={{ color: emailColors.ink2, fontFamily: emailSans, fontSize: '12.5px', lineHeight: 1.45, margin: '4px 0 0' }}>
                        {piece.meta}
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
  )
}

const orderSteps = ['Ordered', 'Packed', 'Shipped', 'Delivered'] as const

type OrderStep = (typeof orderSteps)[number]

export function OrderProgress({ current }: { current: OrderStep }) {
  const reached = orderSteps.indexOf(current)
  const bar = { fontSize: '2px', height: '2px', lineHeight: '2px' } as const
  return (
    <table {...table} width="100%" style={{ margin: '28px 0 36px' }}>
      <tbody>
        <tr>
          {orderSteps.map((step, index) => {
            const segment =
              index === reached
                ? { backgroundColor: emailColors.accent }
                : index < reached
                  ? { borderTop: `2px solid ${emailColors.ink}`, fontSize: 0, height: 0, lineHeight: 0 }
                  : { backgroundColor: emailColors.rule }
            return (
              <td key={step} width="25%" height={index < reached ? 0 : 2} style={{ ...bar, ...segment, width: '25%' }}>
                &nbsp;
              </td>
            )
          })}
        </tr>
        <tr>
          {orderSteps.map((step, index) => {
            const isCurrent = index === reached
            return (
              <td key={step} style={{ padding: '10px 0 0', verticalAlign: 'top' }}>
                <span
                  className={isCurrent ? 'gop-accent' : 'gop-ink3'}
                  style={{
                    color: isCurrent ? emailColors.accent : emailColors.ink3,
                    fontFamily: emailSans,
                    fontSize: '11.5px',
                    fontWeight: isCurrent ? 600 : 500,
                    letterSpacing: '0.06em',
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

export function Totals({ rows, total }: { rows: (readonly [ReactNode, string] | null | false | undefined)[]; total: readonly [string, string] }) {
  const shown = rows.filter((row): row is readonly [ReactNode, string] => Boolean(row))
  const cell = { color: emailColors.ink2, fontFamily: emailSans, fontSize: '15px', lineHeight: 1.5, padding: '4px 0' } as const
  const strong = { ...headingType, borderTop: `1px solid ${emailColors.strongRule}`, color: emailColors.ink, fontSize: '20px', lineHeight: 1.3, padding: '14px 0 0' } as const
  return (
    <table {...table} width="100%" style={{ borderTop: `1px solid ${emailColors.rule}`, margin: '0 0 8px' }}>
      <tbody>
        <tr>
          <td colSpan={2} style={{ fontSize: 0, height: '12px', lineHeight: 0 }}>&nbsp;</td>
        </tr>
        {shown.map(([label, amount], index) => (
          <tr key={index}>
            <td className="gop-ink2" style={cell}>{label}</td>
            <td className="gop-ink2" align="right" style={{ ...cell, textAlign: 'right', whiteSpace: 'nowrap' }}>{amount}</td>
          </tr>
        ))}
        <tr>
          <td colSpan={2} style={{ fontSize: 0, height: '10px', lineHeight: 0 }}>&nbsp;</td>
        </tr>
        <tr>
          <td className="gop-ink" style={strong}>{total[0]}</td>
          <td className="gop-ink" align="right" style={{ ...strong, textAlign: 'right', whiteSpace: 'nowrap' }}>{total[1]}</td>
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

function countryName(country: string): string {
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
      className="gop-ink"
      style={{
        borderLeft: `1px solid ${emailColors.strongRule}`,
        color: emailColors.ink,
        fontFamily: emailSerif,
        fontSize: '17px',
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
          <td style={{ borderBottom: `1px solid ${emailColors.rule}`, borderTop: `1px solid ${emailColors.rule}`, padding: '18px 0' }}>
            <p className="gop-ink3" style={{ color: emailColors.ink3, fontFamily: emailSans, fontSize: '13.5px', lineHeight: 1.5, margin: '0 0 6px' }}>{label}</p>
            <p className="gop-ink" style={{ color: emailColors.ink, fontFamily: emailMono, fontSize: '24px', fontWeight: 700, letterSpacing: '0.08em', lineHeight: 1.3, margin: children ? '0 0 10px' : 0, overflowWrap: 'anywhere' }}>
              {code}
            </p>
            {children ? (
              <p className="gop-ink2" style={{ color: emailColors.ink2, fontFamily: emailSans, fontSize: '13.5px', lineHeight: 1.55, margin: 0 }}>{children}</p>
            ) : null}
          </td>
        </tr>
      </tbody>
    </table>
  )
}

const closingPhotoPath = '/images/studio/steph-palm-opals.jpg'

function ClosingBand({ baseUrl }: { baseUrl: string }) {
  return (
    <table {...table} width="100%" className="gop-plinth" style={{ backgroundColor: emailColors.plinth }}>
      <tbody>
        <tr>
          <td align="center">
            <table {...table} width="600" style={{ maxWidth: '600px', width: '100%' }}>
              <tbody>
                <tr>
                  <td>
                    <img
                      src={`${baseUrl}${closingPhotoPath}`}
                      alt="An open palm holding about thirty cut Australian opals, black, white and crystal"
                      width="600"
                      style={{ display: 'block', height: 'auto', maxWidth: '100%', width: '600px' }}
                    />
                  </td>
                </tr>
                <tr>
                  <td className="gop-band-copy" style={{ padding: '32px 32px 44px' }}>
                    <h2 className="gop-ink" style={{ ...headingType, color: emailColors.ink, fontSize: '30px', lineHeight: 1.05, margin: '0 0 12px' }}>
                      Chosen by hand, <i>one stone at a time</i>
                    </h2>
                    <p className="gop-ink2" style={{ color: emailColors.ink2, fontFamily: emailSans, fontSize: '16px', lineHeight: 1.6, margin: 0 }}>
                      Stephanie buys opal direct from Australian miners, mostly from Lightning Ridge and Coober Pedy.
                    </p>
                    <EmailButton href={`${baseUrl}/store`}>Walk the collection</EmailButton>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

function Wordmark({ baseUrl, size }: { baseUrl: string; size: number }) {
  const mark = (
    <span className="gop-ink" style={{ ...headingType, color: emailColors.ink, fontSize: `${size}px`, lineHeight: 1, textDecoration: 'none', whiteSpace: 'nowrap' }}>
      The Good <i>Opal</i> Co
    </span>
  )
  return baseUrl ? (
    <a href={baseUrl} style={{ color: emailColors.ink, textDecoration: 'none' }}>
      {mark}
    </a>
  ) : (
    mark
  )
}

const footerLinks = [
  ['/store', 'All pieces'],
  ['/shipping', 'Shipping'],
  ['/returns', 'Returns'],
  ['/faq', 'Questions'],
  ['/about', 'Our story'],
] as const

interface EmailFrameProps {
  preview: string
  baseUrl: string
  supportEmail: string
  footnote?: ReactNode
  forOwner?: boolean
  closingBand?: boolean
  children: ReactNode
}

export function EmailFrame({ preview, baseUrl, supportEmail, footnote, forOwner = false, closingBand = true, children }: EmailFrameProps) {
  const footerText = { color: emailColors.ink3, fontFamily: emailSans, fontSize: '13px', lineHeight: 1.65, margin: '0 0 10px' } as const
  const footerLink = { color: emailColors.ink2, textDecoration: 'none' } as const

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="x-apple-disable-message-reformatting" />
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light" />
        <link href={fontsHref} rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: frameCss }} />
      </head>
      <body className="body gop-page" style={{ backgroundColor: emailColors.page, margin: 0, padding: 0 }}>
        <div style={{ color: emailColors.page, display: 'none', fontSize: '1px', lineHeight: '1px', maxHeight: 0, maxWidth: 0, opacity: 0, overflow: 'hidden' }}>
          {preview}
          {' ‌'.repeat(90)}
        </div>
        <table {...table} width="100%" className="gop-page" style={{ backgroundColor: emailColors.page }}>
          <tbody>
            <tr>
              <td align="center" style={{ borderBottom: `1px solid ${emailColors.rule}` }}>
                <table {...table} width="600" style={{ maxWidth: '600px', width: '100%' }}>
                  <tbody>
                    <tr>
                      <td className="gop-pad" style={{ padding: '18px 32px', verticalAlign: 'middle' }}>
                        <Wordmark baseUrl={baseUrl} size={20} />
                      </td>
                      {baseUrl && !forOwner ? (
                        <td className="gop-pad" align="right" style={{ padding: '18px 32px', textAlign: 'right', verticalAlign: 'middle' }}>
                          <a href={`${baseUrl}/store`} className="gop-ink2" style={{ color: emailColors.ink2, fontFamily: emailSans, fontSize: '13.5px', textDecoration: 'none' }}>
                            Shop
                          </a>
                        </td>
                      ) : null}
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center">
                <table {...table} width="600" style={{ maxWidth: '600px', width: '100%' }}>
                  <tbody>
                    <tr>
                      <td className="gop-pad gop-ink" style={{ color: emailColors.ink, fontFamily: emailSans, padding: '36px 32px 20px' }}>
                        {children}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            {baseUrl && !forOwner && closingBand ? (
              <tr>
                <td style={{ paddingTop: '16px' }}>
                  <ClosingBand baseUrl={baseUrl} />
                </td>
              </tr>
            ) : null}
            <tr>
              <td align="center">
                <table {...table} width="600" style={{ maxWidth: '600px', width: '100%' }}>
                  <tbody>
                    <tr>
                      <td className="gop-pad" style={{ padding: forOwner ? '0 32px 40px' : '36px 32px 44px' }}>
                        {forOwner ? (
                          <>
                            <Rule spacing={20} />
                            <p className="gop-ink3" style={footerText}>Sent to you by goodopalco.com.</p>
                          </>
                        ) : (
                          <>
                            <p style={{ margin: '0 0 8px' }}>
                              <Wordmark baseUrl={baseUrl} size={20} />
                            </p>
                            <p className="gop-ink3" style={{ ...footerText, margin: '0 0 18px' }}>Australian opal that doesn&apos;t cost the earth</p>
                            {baseUrl ? (
                              <p className="gop-ink2" style={{ ...footerText, color: emailColors.ink2, fontSize: '13.5px' }}>
                                {footerLinks.map(([path, label], index) => (
                                  <span key={path}>
                                    {index > 0 ? <span className="gop-ink3" style={{ color: emailColors.ink3 }}>{'  ·  '}</span> : null}
                                    <a href={`${baseUrl}${path}`} className="gop-ink2" style={footerLink}>
                                      {label}
                                    </a>
                                  </span>
                                ))}
                              </p>
                            ) : null}
                            {supportEmail ? (
                              <p className="gop-ink3" style={footerText}>
                                Questions? Reply to this email or write to{' '}
                                <a href={`mailto:${supportEmail}`} className="gop-ink3" style={{ color: emailColors.ink3, textDecoration: 'underline' }}>
                                  {supportEmail}
                                </a>
                                .
                              </p>
                            ) : null}
                          </>
                        )}
                        {footnote ? (
                          <p className="gop-ink3" style={{ ...footerText, margin: '16px 0 0' }}>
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
