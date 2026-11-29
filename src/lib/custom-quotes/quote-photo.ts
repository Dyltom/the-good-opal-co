import type { Payload } from 'payload'
import { ringConfigSchema } from '@/components/custom-builder/config'
import type { EmailPiece } from '@/emails/email-frame'
import { cardImageUrl } from '@/lib/email-images'
import type { Enquiry } from '@/types/payload-types'

export async function quoteOpalPhoto(
  payload: Pick<Payload, 'findByID'>,
  enquiry: Pick<Enquiry, 'designConfiguration'> | null | undefined
): Promise<EmailPiece | undefined> {
  const config = ringConfigSchema.safeParse(enquiry?.designConfiguration)
  const opalId = config.success ? config.data.opalId : undefined
  if (!opalId || !/^\d+$/.test(opalId)) return undefined
  try {
    const product = await payload.findByID({ collection: 'products', id: Number(opalId), depth: 1, overrideAccess: true })
    const image = cardImageUrl(product.images?.[0]?.image)
    return image ? { name: product.name, image } : undefined
  } catch {
    return undefined
  }
}
