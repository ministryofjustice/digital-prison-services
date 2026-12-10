/**
 * @jest-environment node
 */
import { SpanKind, type SpanInfo } from '@ministryofjustice/hmpps-azure-telemetry'
import ignoreNotFoundErrors from './ignoreNotFound'

const span = (kind: SpanKind, attributes: SpanInfo['attributes']) => ({ kind, attributes }) as SpanInfo

describe('Ignore http NotFound errors span filter', () => {
  it.each(['http.response.status_code', 'http.status_code'])('drops outgoing calls with a 404 %s', attribute => {
    expect(ignoreNotFoundErrors(span(SpanKind.CLIENT, { [attribute]: 404 }))).toBe(false)
  })

  it('keeps outgoing calls with other status codes', () => {
    expect(ignoreNotFoundErrors(span(SpanKind.CLIENT, { 'http.response.status_code': 500 }))).toBe(true)
  })

  it('keeps incoming requests that return 404', () => {
    expect(ignoreNotFoundErrors(span(SpanKind.SERVER, { 'http.response.status_code': 404 }))).toBe(true)
  })
})
