export function createContentSecurityPolicy(
  nodeEnv = process.env.NODE_ENV,
  googleAnalyticsMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
  clarityProjectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID,
  metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID
): string {
  const googleAnalyticsScriptSource = googleAnalyticsMeasurementId?.trim()
    ? ' https://www.googletagmanager.com'
    : ''
  const metaPixelScriptSource = metaPixelId?.trim() ? ' https://connect.facebook.net' : ''
  const clarityScriptSource = clarityProjectId?.trim() ? ' https://www.clarity.ms https://*.clarity.ms' : ''

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "connect-src 'self' https: wss:",
    "font-src 'self' data:",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `frame-src 'self' https://checkout.stripe.com https://www.google.com https://apis.google.com${
      metaPixelId?.trim() ? ' https://www.facebook.com' : ''
    }`,
    "img-src 'self' blob: data: https:",
    "object-src 'none'",
    `script-src 'self' 'unsafe-inline'${
      nodeEnv === 'production' ? '' : " 'unsafe-eval'"
    } https://apis.google.com https://www.gstatic.com${googleAnalyticsScriptSource}${clarityScriptSource}${metaPixelScriptSource}`,
    "style-src 'self' 'unsafe-inline'",
    "worker-src 'self' blob:",
    'upgrade-insecure-requests',
  ].join('; ')
}
