/**
 * @jest-environment node
 */
import express from 'express'
import request from 'supertest'
import setupApiRoutes from '../setupApiRoutes'

const app = express()
app.use(
  setupApiRoutes({
    prisonApi: {},
    locationsInsidePrisonApi: {},
    oauthApi: {},
    getClientCredentialsTokens: jest.fn(),
    hmppsManageUsersApi: {},
    caseNotesApi: {},
  }),
)

it.each([
  '/api/houseblocklist',
  '/api/activityList',
  '/api/attendance/absence-reasons',
  '/api/attendance/batch',
  '/api/attendance',
  '/api/prisoners-unaccounted-for',
])('does not expose the retired route %s', async (path) => {
  await request(app).get(path).expect(404)
})

it('retains the unrelated bulk appointments CSV template', async () => {
  await request(app).get('/bulk-appointments/csv-template').expect(200).expect('Prison number\n,\n')
})
