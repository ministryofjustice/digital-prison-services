/**
 * @jest-environment node
 */
import type { Request, Response } from 'express'
import { getUserTelemetryAttributes } from './addUserDataToTelemetry'

const req = (referer?: string) => ({ headers: { referer } }) as Request
const res = (user?: object) => ({ locals: { user } }) as unknown as Response

describe('getUserTelemetryAttributes', () => {
  it('returns the username, active caseload and referer', () => {
    expect(
      getUserTelemetryAttributes(
        req('some-site.com'),
        res({ username: 'test-user', activeCaseLoad: { caseLoadId: 'LII' } }),
      ),
    ).toStrictEqual({ username: 'test-user', activeCaseLoadId: 'LII', referer: 'some-site.com' })
  })

  it('returns nothing when there is no user', () => {
    expect(getUserTelemetryAttributes(req('some-site.com'), res())).toStrictEqual({})
  })
})
