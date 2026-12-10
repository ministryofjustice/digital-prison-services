/**
 * @jest-environment node
 */
import { toEventAttributes } from '../telemetry'

describe('toEventAttributes', () => {
  it('drops empty values and serialises objects and arrays', () => {
    expect(
      toEventAttributes({
        username: 'user1',
        count: 2,
        enabled: false,
        caseLoadId: undefined,
        searchText: null,
        offenderNos: ['A1234AA', 'A1234AB'],
        filters: { genderFilter: 'M' },
      }),
    ).toStrictEqual({
      username: 'user1',
      count: 2,
      enabled: false,
      offenderNos: '["A1234AA","A1234AB"]',
      filters: '{"genderFilter":"M"}',
    })
  })
})
