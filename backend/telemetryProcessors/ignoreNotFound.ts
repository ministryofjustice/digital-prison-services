import { SpanKind, type SpanFilterFn } from '@ministryofjustice/hmpps-azure-telemetry'

const ignoreNotFoundErrors: SpanFilterFn = ({ kind, attributes }) => {
  if (kind !== SpanKind.CLIENT) return true

  const statusCode = attributes?.['http.response.status_code'] ?? attributes?.['http.status_code']
  return Number(statusCode) !== 404
}

export default ignoreNotFoundErrors
