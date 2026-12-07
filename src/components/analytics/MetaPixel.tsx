const PIXEL_ID = /^\d{5,20}$/

export function metaPixelScript(id: string): string {
  return `(function(){if(location.pathname.indexOf('/quote')===0)return;if(window.fbq)return;var n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!window._fbq)window._fbq=n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[];n('init','${id}');n('track','PageView');var loaded=false;function consented(){try{return JSON.parse(localStorage.getItem('cookie-consent')||'{}').analytics===true}catch(e){return false}}function load(){if(loaded||!consented())return;loaded=true;var s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(s)}addEventListener('cookie-consent-updated',load);if(document.readyState==='complete')load();else addEventListener('load',function(){(window.requestIdleCallback||setTimeout)(load)})})()`
}

export function MetaPixel() {
  const id = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim()
  if (!id || !PIXEL_ID.test(id) || process.env.NODE_ENV !== 'production') return null
  return <script id="meta-pixel" dangerouslySetInnerHTML={{ __html: metaPixelScript(id) }} />
}
