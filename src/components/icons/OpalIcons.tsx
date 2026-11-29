import type { SVGProps } from 'react'

export interface OpalIconProps extends SVGProps<SVGSVGElement> {
  size?: number
}

function baseProps(size: number, props: OpalIconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    ...props,
  }
}

export function OpalCabochonIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <ellipse cx="12" cy="12" rx="6.8" ry="9.2" />
      <path d="M9.2 6.8c.9-.9 2.1-1.3 3.2-1.1" opacity="0.85" />
      <path d="M8.6 13.4 11.4 10.6 15.2 12.2 12.6 16.4Z" opacity="0.65" />
      <path d="M13.8 8.3l1.3 1.1" opacity="0.7" />
    </svg>
  )
}

export function BezelRingIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="14.2" r="6.5" />
      <ellipse cx="12" cy="6.6" rx="4.2" ry="3.1" fill="currentColor" fillOpacity="0.1" />
      <ellipse cx="12" cy="6.6" rx="2.4" ry="1.6" opacity="0.75" />
    </svg>
  )
}

export function GranulatedHaloRingIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <ellipse cx="12" cy="12" rx="4.2" ry="5.5" fill="currentColor" fillOpacity="0.1" />
      <circle cx="12" cy="3.8" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.4" cy="5.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="19" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="19" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.4" cy="18.8" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="20.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="7.6" cy="18.8" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="7.6" cy="5.2" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function ClawRingIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <ellipse cx="12" cy="12" rx="5.2" ry="6.8" fill="currentColor" fillOpacity="0.1" />
      <path d="M7.6 7.4 9.2 9M16.4 7.4 14.8 9M7.6 16.6 9.2 15M16.4 16.6 14.8 15" strokeWidth="1.9" />
    </svg>
  )
}

export function AustralianOriginIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M5.2 10.6 7.5 7.4 10.7 6.8 12.1 5.2 14.1 6.7 15.6 5.4 18.4 8.7 19.6 12.2 18.2 15.6 15.6 17.2 13.7 15.7 10.6 15.5 7.2 16.5 4.8 14.3Z" />
      <path d="M15.4 19.2c.6.4 1.3.3 1.7-.2" />
      <circle cx="14.4" cy="11.6" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function LoupeInspectIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="10.2" cy="11.4" r="5.6" />
      <circle cx="10.2" cy="11.4" r="3.2" opacity="0.65" />
      <path d="M15.4 9.2 19.8 7.5c.8-.3 1.6.3 1.6 1.2v5.4c0 .9-.8 1.5-1.6 1.2l-4.4-1.7" />
      <circle cx="18.4" cy="11.4" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function CraftBenchIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M14.8 5.2 18.8 9.2 16.2 11.8 12.2 7.8Z" />
      <path d="M13.6 9.2 5.4 17.4a1.4 1.4 0 0 0 2 2l8.2-8.2" />
      <path d="M5 7.5h3.5M6.75 5.75v3.5" opacity="0.7" />
    </svg>
  )
}

export function GiftBoxIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="4" y="9.5" width="16" height="10.5" rx="1.8" />
      <path d="M3 9.5h18" />
      <path d="M12 9.5V20" />
      <path d="M12 9.5H8.8a2.1 2.1 0 1 1 0-4.2C10.9 5.3 12 9.5 12 9.5Z" />
      <path d="M12 9.5h3.2a2.1 2.1 0 1 0 0-4.2C13.1 5.3 12 9.5 12 9.5Z" />
    </svg>
  )
}

export function CareDropIcon({ size = 20, ...props }: OpalIconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 3.4C9 7.8 6.4 10.9 6.4 14.3a5.6 5.6 0 1 0 11.2 0c0-3.4-2.6-6.5-5.6-10.9Z" />
      <path d="M9.6 14.4a2.4 2.4 0 0 0 2.4 2.4" opacity="0.75" />
    </svg>
  )
}

export type OpalShapeKind = 'oval' | 'round' | 'elongated' | 'cushion' | 'pear' | 'heart'

export function OpalSilhouetteIcon({
  shape,
  size = 18,
  ...props
}: OpalIconProps & { shape: OpalShapeKind }) {
  return (
    <svg {...baseProps(size, props)}>
      {shape === 'round' && <circle cx="12" cy="12" r="7.5" fill="currentColor" fillOpacity="0.1" />}
      {shape === 'oval' && (
        <ellipse cx="12" cy="12" rx="6" ry="8.4" fill="currentColor" fillOpacity="0.1" />
      )}
      {shape === 'elongated' && (
        <ellipse cx="12" cy="12" rx="4.8" ry="9.2" fill="currentColor" fillOpacity="0.1" />
      )}
      {shape === 'cushion' && (
        <rect
          x="5.2"
          y="5.2"
          width="13.6"
          height="13.6"
          rx="3.8"
          fill="currentColor"
          fillOpacity="0.1"
        />
      )}
      {shape === 'pear' && (
        <path
          d="M12 3.5c2.9 3.7 6.2 7.2 6.2 10.6a6.2 6.2 0 1 1-12.4 0c0-3.4 3.3-6.9 6.2-10.6Z"
          fill="currentColor"
          fillOpacity="0.1"
        />
      )}
      {shape === 'heart' && (
        <path
          d="M12 19.6 5.6 13.4a4.2 4.2 0 0 1 6-5.9l.4.4.4-.4a4.2 4.2 0 0 1 6 5.9Z"
          fill="currentColor"
          fillOpacity="0.1"
        />
      )}
    </svg>
  )
}
