import { telemetry } from '@ministryofjustice/hmpps-azure-telemetry'

type EventAttributes = Record<string, string | number | boolean>

const isPrimitive = (value: unknown): value is string | number | boolean =>
  ['string', 'number', 'boolean'].includes(typeof value)

// Event attributes only accept primitives, so drop empty values and serialise objects and arrays as JSON
export const toEventAttributes = (properties: Record<string, unknown>): EventAttributes =>
  Object.fromEntries(
    Object.entries(properties)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [key, isPrimitive(value) ? value : JSON.stringify(value)]),
  )

export const trackEvent = (name: string, properties: Record<string, unknown> = {}): void =>
  telemetry.trackEvent(name, toEventAttributes(properties))

export default { trackEvent }
