import { cookies } from 'next/headers'
import { AD_CLICK_COOKIE, formatAdClickId, parseAdClickId } from './click-id'

export async function requestAdClickId(): Promise<string | undefined> {
  try {
    const click = parseAdClickId((await cookies()).get(AD_CLICK_COOKIE)?.value)
    return click ? formatAdClickId(click) : undefined
  } catch {
    return undefined
  }
}
