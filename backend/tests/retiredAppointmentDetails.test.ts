/**
 * @jest-environment node
 */
import express from 'express'
import request from 'supertest'
import config from '../config'
import routes from '../routes'

jest.mock('../raiseAnalyticsEvent', () => jest.fn())
jest.mock('../contentfulClient', () => ({
  getEntries: jest.fn().mockResolvedValue({ items: [] }),
}))

const app = express()
app.use((req, _res, next) => {
  req.session = { userDetails: { activeCaseLoadId: req.get('X-Caseload') } } as typeof req.session
  next()
})
app.use(
  routes({
    prisonApi: {},
    prisonerAlertsApi: {},
    locationsInsidePrisonApi: {},
    oauthApi: {},
    hmppsManageUsersApi: {},
    deliusIntegrationApi: {},
    dataComplianceApi: {},
    caseNotesApi: {},
    offenderSearchApi: {},
    curiousApi: {},
    whereaboutsMaintenanceMode: false,
    nomisMapping: {},
    permissionsApi: {},
  }),
)

it('retains the appointments service redirect for rolled-out prisons', async () => {
  const { url, enabled_prisons: enabledPrisons } = config.apis.appointments
  config.apis.appointments.url = 'https://appointments.example'
  config.apis.appointments.enabled_prisons = 'MDI'
  try {
    await request(app)
      .get('/appointment-details/123/confirm-deletion')
      .set('X-Caseload', 'MDI')
      .expect(302)
      .expect('Location', 'https://appointments.example')
    await request(app).get('/appointment-details/123').set('X-Caseload', 'LEI').expect(404)
  } finally {
    config.apis.appointments.url = url
    config.apis.appointments.enabled_prisons = enabledPrisons
  }
})
