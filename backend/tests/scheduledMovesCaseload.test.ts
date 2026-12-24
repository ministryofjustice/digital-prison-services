import currentUser from '../middleware/currentUser'
import scheduledMoves from '../controllers/whereabouts/scheduledMoves'

describe('Scheduled movements after an external caseload switch', () => {
  let req
  let res

  beforeEach(() => {
    req = { xhr: false, session: { userDetails: null, allCaseloads: [], data: null }, query: {} }
    res = { locals: { access_token: '', user: {} }, render: jest.fn() }
  })

  it('uses the newly selected caseload on each visit, including when switching back', async () => {
    let activeCaseLoadId = 'LEI'
    const prisonApi = {
      userCaseLoads: jest.fn().mockResolvedValue([
        { caseLoadId: 'LEI', description: 'Leeds' },
        { caseLoadId: 'MDI', description: 'Moorland' },
      ]),
      setActiveCaseload: jest.fn(),
      getMovementReasons: jest.fn().mockResolvedValue([]),
      getAgencyDetails: jest.fn().mockImplementation((context, id) => ({ description: id })),
      getTransfers: jest.fn().mockImplementation((context, { agencyId }) => ({
        courtEvents: [],
        transferEvents: [],
        releaseEvents: [{ offenderNo: agencyId, eventStatus: 'SCH', movementReasonDescription: 'Release' }],
      })),
      getPrisonerProperty: jest.fn().mockResolvedValue([]),
    }
    const hmppsManageUsersApi = {
      currentUser: jest.fn().mockImplementation(() => ({
        username: 'TEST_USER',
        name: 'Test User',
      })),
      currentUserCaseloads: jest.fn().mockImplementation(() => ({
        activeCaseload: { id: activeCaseLoadId, name: activeCaseLoadId, function: 'GENERAL' },
        caseloads: [],
      })),
    }
    const systemOauthClient = { getClientCredentialsTokens: jest.fn().mockResolvedValue({}) }
    const offenderSearchApi = {
      getPrisonersDetails: jest.fn().mockImplementation((context, ids) =>
        ids.map((id) => ({
          prisonerNumber: id,
          firstName: 'Test',
          lastName: id,
          bookingId: 1,
          status: 'ACTIVE IN',
          alerts: [],
        }))
      ),
    }
    const userMiddleware = currentUser({
      prisonApi,
      hmppsManageUsersApi,
      getClientCredentialsTokens: systemOauthClient.getClientCredentialsTokens,
    })
    const moves = scheduledMoves({ prisonApi, offenderSearchApi, systemOauthClient, prisonerAlertsApi: {} })
    const visit = async (caseload) => {
      activeCaseLoadId = caseload
      await userMiddleware(req, res, jest.fn())
      await moves.index(req, res)

      expect(prisonApi.getTransfers).toHaveBeenLastCalledWith(
        res.locals,
        expect.objectContaining({ agencyId: caseload })
      )
      expect(res.render).toHaveBeenLastCalledWith(
        'whereabouts/scheduledMoves.njk',
        expect.objectContaining({
          agencyDescription: caseload,
          releaseEvents: [expect.objectContaining({ prisonerNumber: caseload })],
        })
      )
    }

    await visit('LEI')
    await visit('MDI')
    await visit('LEI')
  })
})
