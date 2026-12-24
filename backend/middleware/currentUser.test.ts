import * as jwt from 'jsonwebtoken'
import currentUser from './currentUser'

describe('Current user', () => {
  const prisonApi = {
    userCaseLoads: jest.fn(),
    setActiveCaseload: jest.fn(),
  }
  const hmppsManageUsersApi = {
    currentUser: jest.fn(),
    currentUserCaseloads: jest.fn(),
  }
  const systemToken = { system: 'system' }
  const getClientCredentialsTokens = jest.fn()
  let req
  let res

  beforeEach(() => {
    jest.resetAllMocks()
    hmppsManageUsersApi.currentUser.mockResolvedValue({
      username: 'BSMITH',
      name: 'Bob Smith',
    })
    hmppsManageUsersApi.currentUserCaseloads.mockResolvedValue({
      activeCaseload: { id: 'MDI', name: 'Moorland', function: 'GENERAL' },
      caseloads: [{ id: 'MDI', name: 'Moorland', function: 'GENERAL' }],
    })

    prisonApi.userCaseLoads.mockResolvedValue([{ caseLoadId: 'MDI', description: 'Moorland' }])
    getClientCredentialsTokens.mockResolvedValue(systemToken)
    req = { xhr: false, session: { userDetails: null, allCaseloads: [], userBackLink: '' } }
    res = { locals: { access_token: '', user: {} } }
  })

  it('should request and store user details', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })

    await controller(req, res, () => {})

    expect(hmppsManageUsersApi.currentUser).toHaveBeenCalled()
    expect(req.session.userDetails).toEqual({
      username: 'BSMITH',
      name: 'Bob Smith',
      activeCaseLoadId: 'MDI',
    })
  })

  it('should request and store user case loads', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })

    await controller(req, res, () => {})

    expect(prisonApi.userCaseLoads).toHaveBeenCalled()
    expect(req.session.allCaseloads).toEqual([{ caseLoadId: 'MDI', description: 'Moorland' }])
  })

  it('should stash data into res.locals', async () => {
    res.locals.access_token = jwt.sign({ authorities: ['ROLE_PRISON'] }, 'secret')
    req.session.userBackLink = 'http://backlink'

    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })

    await controller(req, res, () => {})

    expect(res.locals.user).toEqual({
      username: 'BSMITH',
      userRoles: ['ROLE_PRISON'],
      allCaseloads: [
        {
          caseLoadId: 'MDI',
          description: 'Moorland',
        },
      ],
      activeCaseLoad: {
        caseLoadId: 'MDI',
        description: 'Moorland',
      },
      backLink: 'http://backlink',
      displayName: 'B. Smith',
    })
  })

  it('should stash user identifiers from the token into res.locals', async () => {
    res.locals.access_token = jwt.sign(
      { authorities: [], user_id: '12345', user_uuid: 'a1b2c3d4-0000-0000-0000-000000000000' },
      'secret',
    )

    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })

    await controller(req, res, () => {})

    expect(res.locals.user).toEqual(
      expect.objectContaining({ userId: '12345', userUuid: 'a1b2c3d4-0000-0000-0000-000000000000' }),
    )
  })

  it('ignore xhr requests', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.xhr = true

    const next = jest.fn()

    await controller(req, res, next)

    expect(hmppsManageUsersApi.currentUser.mock.calls.length).toEqual(0)
    expect(hmppsManageUsersApi.currentUserCaseloads).not.toHaveBeenCalled()
    expect(prisonApi.userCaseLoads.mock.calls.length).toEqual(0)
    expect(next).toHaveBeenCalled()
  })

  it('should default active caseload when not set', async () => {
    hmppsManageUsersApi.currentUserCaseloads.mockResolvedValue({ activeCaseload: null, caseloads: [] })

    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })

    await controller(req, res, () => {})

    expect(hmppsManageUsersApi.currentUser).toHaveBeenCalled()
    expect(prisonApi.setActiveCaseload).toHaveBeenCalledWith(systemToken, {
      caseLoadId: 'MDI',
      description: 'Moorland',
    })
    expect(req.session.userDetails).toEqual({
      username: 'BSMITH',
      name: 'Bob Smith',
      activeCaseLoadId: 'MDI',
    })
  })

  it('should not set caseload when already set', async () => {
    hmppsManageUsersApi.currentUser.mockResolvedValue({
      username: 'BSMITH',
      name: 'Bob Smith',
      activeCaseLoadId: 'MDI',
    })

    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })

    req.session.userDetails = { username: 'BSMITH', activeCaseLoadId: 'MDI', name: 'Bob Smith' }
    req.session.allCaseloads = [{ caseLoadId: 'MDI', description: 'Moorland' }]

    await controller(req, res, () => {})

    expect(hmppsManageUsersApi.currentUser).toHaveBeenCalled()
    expect(prisonApi.setActiveCaseload).not.toHaveBeenCalled()
    expect(req.session.userDetails).toEqual({
      username: 'BSMITH',
      name: 'Bob Smith',
      activeCaseLoadId: 'MDI',
    })
  })

  it('refreshes the caseload and clears journey data when it changes in another application', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    hmppsManageUsersApi.currentUser.mockResolvedValue({
      username: 'BSMITH',
      name: 'Bob Smith',
      activeCaseLoadId: 'LEI',
    })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'LEI' }
    req.session.allCaseloads = [{ caseLoadId: 'LEI', description: 'Leeds' }]
    req.session.data = { prisonSpecificData: 'old data' }
    prisonApi.userCaseLoads.mockResolvedValue([
      { caseLoadId: 'LEI', description: 'Leeds' },
      { caseLoadId: 'MDI', description: 'Moorland' },
    ])

    await controller(req, res, () => {})

    expect(req.session.userDetails.activeCaseLoadId).toBe('MDI')
    expect(req.session.data).toBeNull()
    expect(res.locals.user.activeCaseLoad.caseLoadId).toBe('MDI')
    expect(prisonApi.setActiveCaseload).not.toHaveBeenCalled()
  })

  it('retains journey data when the caseload has not changed', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'MDI' }
    req.session.allCaseloads = [{ caseLoadId: 'MDI', description: 'Moorland' }]
    req.session.data = { ongoing: true }

    await controller(req, res, () => {})

    expect(req.session.data).toEqual({ ongoing: true })
    expect(prisonApi.userCaseLoads).not.toHaveBeenCalled()
  })

  it('does not continue with a stale caseload if the current user lookup fails', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'MDI' }
    req.session.allCaseloads = [{ caseLoadId: 'MDI', description: 'Moorland' }]
    const next = jest.fn()
    hmppsManageUsersApi.currentUser.mockRejectedValue(new Error('Manage Users unavailable'))

    await expect(controller(req, res, next)).rejects.toThrow('Manage Users unavailable')
    expect(next).not.toHaveBeenCalled()
  })

  it('does not continue if the caseload lookup fails', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'LEI' }
    req.session.data = { ongoing: true }
    hmppsManageUsersApi.currentUserCaseloads.mockRejectedValue(new Error('Caseload lookup failed'))
    const next = jest.fn()

    await expect(controller(req, res, next)).rejects.toThrow('Caseload lookup failed')
    expect(req.session.userDetails.activeCaseLoadId).toBe('LEI')
    expect(req.session.data).toEqual({ ongoing: true })
    expect(next).not.toHaveBeenCalled()
  })

  it('does not treat an invalid caseload response as a missing active caseload', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'LEI' }
    hmppsManageUsersApi.currentUserCaseloads.mockResolvedValue({})

    await expect(controller(req, res, jest.fn())).rejects.toThrow('Invalid current user caseload response')
    expect(req.session.userDetails.activeCaseLoadId).toBe('LEI')
  })

  it('does not update the session if refreshing the caseload list fails', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'LEI' }
    req.session.allCaseloads = [{ caseLoadId: 'LEI', description: 'Leeds' }]
    req.session.data = { ongoing: true }
    const next = jest.fn()
    prisonApi.userCaseLoads.mockRejectedValue(new Error('Prison API unavailable'))

    await expect(controller(req, res, next)).rejects.toThrow('Prison API unavailable')
    expect(next).not.toHaveBeenCalled()
    expect(req.session.userDetails.activeCaseLoadId).toBe('LEI')
    expect(req.session.data).toEqual({ ongoing: true })
  })

  it.each([null, undefined])('retains the existing session when the active caseload is %s', async activeCaseload => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'LEI' }
    req.session.allCaseloads = [{ caseLoadId: 'LEI', description: 'Leeds' }]
    req.session.data = { ongoing: true }
    hmppsManageUsersApi.currentUserCaseloads.mockResolvedValue({ activeCaseload, caseloads: [] })
    const next = jest.fn()

    await controller(req, res, next)
    expect(next).toHaveBeenCalled()
    expect(req.session.userDetails.activeCaseLoadId).toBe('LEI')
    expect(req.session.data).toEqual({ ongoing: true })
    expect(res.locals.user.activeCaseLoad.caseLoadId).toBe('LEI')
    expect(prisonApi.setActiveCaseload).not.toHaveBeenCalled()
  })

  it('does not select a different caseload if the cached caseload is absent from the session list', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'LEI' }
    req.session.allCaseloads = [{ caseLoadId: 'MDI', description: 'Moorland' }]
    hmppsManageUsersApi.currentUserCaseloads.mockResolvedValue({ activeCaseload: null, caseloads: [] })

    await expect(controller(req, res, jest.fn())).rejects.toThrow(
      'Existing active caseload is not in the session caseload list',
    )
    expect(prisonApi.setActiveCaseload).not.toHaveBeenCalled()
  })

  it('does not query Manage Users caseloads for an external auth user', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    res.locals.authSource = 'auth'
    prisonApi.userCaseLoads.mockResolvedValue([])
    hmppsManageUsersApi.currentUser.mockResolvedValue({ username: 'EXTERNAL', name: 'External User' })

    await controller(req, res, jest.fn())

    expect(hmppsManageUsersApi.currentUserCaseloads).not.toHaveBeenCalled()
    expect(res.locals.user.activeCaseLoad).toBeNull()
  })

  it('does not select a different caseload when the updated caseload is absent from the list', async () => {
    const controller = currentUser({ prisonApi, hmppsManageUsersApi, getClientCredentialsTokens })
    req.session.userDetails = { username: 'BSMITH', name: 'Bob Smith', activeCaseLoadId: 'LEI' }
    prisonApi.userCaseLoads.mockResolvedValue([{ caseLoadId: 'LEI', description: 'Leeds' }])
    const next = jest.fn()

    await expect(controller(req, res, next)).rejects.toThrow('Current active caseload is not in the user caseload list')
    expect(next).not.toHaveBeenCalled()
    expect(prisonApi.setActiveCaseload).not.toHaveBeenCalled()
    expect(req.session.userDetails.activeCaseLoadId).toBe('LEI')
  })
})
