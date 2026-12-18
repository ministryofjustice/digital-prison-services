import { serviceCheckFactory } from '../controllers/healthCheck'
import healthcheckFactory from '../services/healthCheck'

jest.mock('../controllers/healthCheck', () => ({
  serviceCheckFactory: jest.fn(),
}))

it('reports remaining dependencies without checking Whereabouts', async () => {
  const serviceCheck = jest.mocked(serviceCheckFactory)
  const failure = new Error('unavailable')
  serviceCheck.mockImplementation((name) => () =>
    name === 'prisonApi' ? Promise.reject(failure) : Promise.resolve('UP'),
  )

  const health = healthcheckFactory(
    'auth',
    'manage-users',
    'prison-api',
    'delius',
    'case-notes',
    'token-verification',
    'offender-search',
    'video-link',
    'locations',
    'nomis-mapping',
    'permissions',
  )
  const result = await new Promise<{ status: string; api: Record<string, unknown> }>((resolve) =>
    health((_error, response) => resolve(response)),
  )

  expect(result.status).toBe('DOWN')
  expect(result.api).toEqual({
    auth: 'UP',
    hmppsManageUsers: 'UP',
    prisonApi: failure,
    delius: 'UP',
    casenotes: 'UP',
    tokenverification: 'UP',
    offenderSearch: 'UP',
    locationsInsidePrisonApi: 'UP',
    nomisMapping: 'UP',
    bookAVideoLinkApi: 'UP',
    permissions: 'UP',
  })
  expect(serviceCheck.mock.calls).toEqual([
    ['auth', 'auth'],
    ['hmppsManageUsers', 'manage-users'],
    ['prisonApi', 'prison-api'],
    ['delius', 'delius'],
    ['casenotes', 'case-notes'],
    ['tokenverification', 'token-verification'],
    ['offenderSearch', 'offender-search'],
    ['locationsInsidePrisonApi', 'locations'],
    ['nomisMapping', 'nomis-mapping'],
    ['bookAVideoLinkApi', 'video-link'],
    ['permissions', 'permissions'],
  ])
})
