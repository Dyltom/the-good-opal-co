import type { CollectionConfig } from 'payload'
import { randomBytes } from 'node:crypto'
import { isAdmin } from '../../lib/payload-access.ts'
import {
  markShippedOnTracking,
  sendShipmentNotification,
  shouldSendShipmentNotification,
} from '../../lib/order-shipment.ts'
import { sendOrderStatusEmail } from '../../lib/order-status-emails.ts'
import type { Order } from '../../types/payload-types.ts'

/**
 * Orders Collection
 *
 * Stores customer orders with Stripe integration.
 * Orders are created by the Stripe webhook after successful payment.
 *
 * Key features:
 * - Order tracking and status management
 * - Customer and shipping information
 * - Line items with product details
 * - Stripe session and payment intent IDs
 * - Audit trail with timestamps
 */
export const Orders: CollectionConfig = {
  slug: 'orders',
  defaultSort: '-orderPlacedAt',
  admin: {
    useAsTitle: 'orderNumber',
    defaultColumns: ['orderNumber', 'status', 'total', 'customer.email', 'orderPlacedAt'],
    group: 'E-commerce',
    description: 'Customer orders with payment and shipping details',
    components: {
      beforeListTable: [
        { path: '@/components/payload/help/HelpLinks#HelpLinks', clientProps: { topic: 'orders' } },
        '@/components/payload/MyPostLabelsButton#MyPostLabelsButton',
      ],
    },
  },
  access: {
    // Trusted server-side Local API calls bypass access control by default.
    // REST and GraphQL order access stays admin-only.
    read: isAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    // Order Identification
    {
      name: 'orderNumber',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Unique order identifier (e.g., OPAL-ABC123)',
      },
    },
    {
      name: 'source',
      type: 'text',
      required: true,
      defaultValue: 'stripe',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Order source system',
      },
    },
    {
      name: 'legacyWooId',
      type: 'number',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Original WooCommerce order ID',
      },
    },
    {
      name: 'legacyWooStatus',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'orderPlacedAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'paidAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },

    // Order Status
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Processing', value: 'processing' },
        { label: 'Shipped', value: 'shipped' },
        { label: 'Delivered', value: 'delivered' },
        { label: 'Cancelled', value: 'cancelled' },
        { label: 'Refunded', value: 'refunded' },
        { label: 'Disputed', value: 'disputed' },
      ],
      admin: {
        position: 'sidebar',
      },
    },

    // Customer Information
    {
      name: 'customer',
      type: 'group',
      fields: [
        {
          name: 'email',
          type: 'email',
          required: true,
          index: true,
        },
        {
          name: 'name',
          type: 'text',
          required: true,
        },
        {
          name: 'phone',
          type: 'text',
        },
      ],
    },

    // Shipping Address
    {
      name: 'shippingAddress',
      type: 'group',
      fields: [
        {
          name: 'line1',
          type: 'text',
          required: true,
        },
        {
          name: 'line2',
          type: 'text',
        },
        {
          name: 'city',
          type: 'text',
          required: true,
        },
        {
          name: 'state',
          type: 'text',
        },
        {
          name: 'postalCode',
          type: 'text',
        },
        {
          name: 'country',
          type: 'text',
          required: true,
          defaultValue: 'AU',
        },
      ],
    },
    {
      name: 'billingAddress',
      type: 'group',
      fields: [
        { name: 'line1', type: 'text' },
        { name: 'line2', type: 'text' },
        { name: 'city', type: 'text' },
        { name: 'state', type: 'text' },
        { name: 'postalCode', type: 'text' },
        { name: 'country', type: 'text' },
      ],
    },

    // Order Line Items
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        {
          name: 'productId',
          type: 'text',
          required: true,
        },
        {
          name: 'slug',
          type: 'text',
          required: true,
        },
        {
          name: 'name',
          type: 'text',
          required: true,
        },
        {
          name: 'price',
          type: 'number',
          required: true,
          min: 0,
        },
        {
          name: 'quantity',
          type: 'number',
          required: true,
          min: 1,
        },
        {
          name: 'image',
          type: 'text',
        },
      ],
    },

    // Order Totals
    {
      name: 'subtotal',
      type: 'number',
      required: true,
      min: 0,
      admin: {
        description: 'Sum of item prices before shipping and tax',
      },
    },
    {
      name: 'shipping',
      type: 'number',
      defaultValue: 0,
      min: 0,
    },
    {
      name: 'tax',
      type: 'number',
      defaultValue: 0,
      min: 0,
    },
    {
      name: 'total',
      type: 'number',
      required: true,
      min: 0,
      admin: {
        description: 'Final order total including shipping and tax',
      },
    },
    {
      name: 'giftVoucherCode',
      type: 'text',
      index: true,
      admin: { readOnly: true, description: 'Gift voucher used on this order' },
    },
    {
      name: 'giftVoucherAmount',
      type: 'number',
      min: 0,
      admin: { readOnly: true, description: 'Amount taken off by the gift voucher, in AUD' },
    },
    {
      name: 'currency',
      type: 'text',
      defaultValue: 'AUD',
      admin: {
        position: 'sidebar',
      },
    },

    // Stripe Integration
    {
      name: 'stripeSessionId',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Stripe Checkout Session ID',
      },
    },
    {
      name: 'inventoryReservation',
      type: 'relationship',
      relationTo: 'inventory-reservations',
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Stock reservation consumed by this Stripe order',
      },
    },
    {
      name: 'stripePaymentIntentId',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Stripe Payment Intent ID',
      },
    },
    {
      name: 'stripeRefundedAmount',
      type: 'number',
      min: 0,
      defaultValue: 0,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Cumulative Stripe refund in currency minor units (cents for AUD)',
      },
    },
    {
      name: 'adClickId',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Google or Meta ad click id this sale came from, reported to that ad platform as a conversion',
      },
    },
    {
      name: 'stripeDisputeId',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'stripeDisputeStatus',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'statusBeforeDispute',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Order status restored when a Stripe dispute is won',
      },
    },
    {
      name: 'paymentMethod',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'legacyTransactionId',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'legacyRefunds',
      type: 'json',
      admin: {
        readOnly: true,
        description: 'WooCommerce refund audit data',
      },
    },
    {
      name: 'confirmationEmailSentAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'confirmationEmailError',
      type: 'textarea',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'inventoryRestockedAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'inventoryDecrementedAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'inventoryAlertSentAt',
      label: 'Owner notified at',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'inventoryAlertError',
      label: 'Owner notification error',
      type: 'textarea',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'shipmentEmailSentAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
    {
      name: 'cancellationEmailSentAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'When the buyer was told this order was cancelled',
      },
    },
    {
      name: 'refundEmailSentAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'When the buyer was told this order was refunded',
      },
    },
    {
      name: 'shipmentEmailError',
      type: 'textarea',
      admin: {
        readOnly: true,
        description:
          'Last dispatch-email error. Saving a shipped order with tracking retries delivery.',
      },
    },

    // Shipping & Tracking
    {
      name: 'trackingNumber',
      type: 'text',
      admin: {
        description:
          'Paste the tracking number and save. A Processing order becomes Shipped (Australia Post unless another carrier is chosen) and the buyer is emailed.',
      },
    },
    {
      name: 'shippingCarrier',
      type: 'select',
      options: [
        { label: 'Australia Post', value: 'australia-post' },
        { label: 'StarTrack', value: 'startrack' },
        { label: 'DHL', value: 'dhl' },
        { label: 'FedEx', value: 'fedex' },
        { label: 'Other', value: 'other' },
      ],
    },

    // Internal Notes
    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description: 'Internal notes about this order',
      },
    },
  ],
  timestamps: true,
  hooks: {
    beforeChange: [
      ({ context, data, operation, originalDoc }) => {
        if (
          operation === 'update' &&
          data?.status === 'refunded' &&
          originalDoc?.status !== 'refunded' &&
          originalDoc?.source !== 'paypal' &&
          !context['stripeRefundReconciliation']
        ) {
          throw new Error(
            'Refund status is set only after Stripe confirms the money movement. Refund the payment in Stripe first.'
          )
        }
        // Generate order number on create
        if (operation === 'create' && !data?.orderNumber) {
          const timestamp = Date.now().toString(36).toUpperCase()
          const random = randomBytes(8).toString('hex').toUpperCase()
          return {
            ...data,
            orderNumber: `OPAL-${timestamp}-${random}`,
          }
        }
        return operation === 'update' && data ? markShippedOnTracking(data, originalDoc) : data
      },
    ],
    afterChange: [
      async ({ context, doc, req }) => {
        const order = doc as Order
        if (context['skipShipmentNotification'] || !shouldSendShipmentNotification(order)) {
          return doc
        }

        try {
          await sendShipmentNotification(order, req.payload)
          await req.payload.update({
            collection: 'orders',
            id: order.id,
            data: {
              shipmentEmailSentAt: new Date().toISOString(),
              shipmentEmailError: null,
            },
            context: { ...context, skipShipmentNotification: true },
            req,
          })
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Shipment notification failed'
          await req.payload.update({
            collection: 'orders',
            id: order.id,
            data: { shipmentEmailError: message.slice(0, 1000) },
            context: { ...context, skipShipmentNotification: true },
            req,
          })
          throw error
        }

        return doc
      },
      async ({ doc, operation, previousDoc, req }) => {
        if (operation === 'update') await sendOrderStatusEmail(doc as Order, previousDoc as Order, req)
        return doc
      },
    ],
  },
}
