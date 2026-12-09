/** @jest-environment node */

import express from 'express'
import request from 'supertest'
import setupRedirects from '../setupRedirects'
import config from '../config'

config.app.supportUrl = '//supportUrl'
config.apis.bookVideoLink.url = '//bvl'

describe('setup redirects', () => {
  let agent
  beforeEach(() => {
    const app = express()
    app.use(setupRedirects())

    agent = request.agent(app)
  })

  describe.each(['-dev', '-preprod', ''])('retired whereabouts pages (%s)', environment => {
    const originalActivitiesUrl = config.apis.activities.url
    const originalAppointmentsUrl = config.apis.appointments.url
    const serviceUrl = `https://activities${environment}.prison.service.justice.gov.uk`

    beforeEach(() => {
      config.apis.activities.url = `${serviceUrl}/activities`
      config.apis.appointments.url = `${serviceUrl}/appointments`
    })

    afterEach(() => {
      config.apis.activities.url = originalActivitiesUrl
      config.apis.appointments.url = originalAppointmentsUrl
    })

    it.each([
      ['/manage-prisoner-whereabouts/select-residential-location', '/activities/unlock-list'],
      ['/manage-prisoner-whereabouts/prisoners-unaccounted-for', '/activities/unlock-list'],
      ['/manage-prisoner-whereabouts/select-location', '/activities/unlock-list'],
      [
        '/manage-prisoner-whereabouts/activity-results?date=09/12/2026&location=old-location',
        '/activities/unlock-list',
      ],
      [
        '/manage-prisoner-whereabouts/housing-block-results?agencyId=RSI&groupName=1&date=09/12/2026',
        '/activities/unlock-list',
      ],
      ['/manage-prisoner-whereabouts/attendance-reason-statistics', '/activities/'],
      ['/manage-prisoner-whereabouts/attendance-reason-statistics/reason/AcceptableAbsence', '/activities/'],
      ['/manage-prisoner-whereabouts/attendance-reason-statistics/suspended', '/activities/'],
      ['/attendance-changes?agencyId=RSI&fromDateTime=2026-12-01', '/activities/'],
      ['/view-all-appointments?date=09/12/2026', '/appointments'],
    ])('permanently redirects %s without requiring a caseload or forwarding legacy queries', (path, destination) => {
      return agent.get(path).expect(301).expect('location', `${serviceUrl}${destination}`)
    })
  })

  it.each(['/manage-prisoner-whereabouts', '/manage-prisoner-whereabouts/scheduled-moves'])(
    'leaves %s for the existing whereabouts handlers',
    path => {
      return agent
        .get(path)
        .expect(404)
        .expect(res => expect(res.headers.location).toBeUndefined())
    },
  )

  it('should redirect to the new bulk appointments service when the old url is used', done => {
    agent.get('/add-bulk-appointments').expect('location', '/bulk-appointments/need-to-upload-file').expect(301, done)
  })

  it('should redirect to the new book video link service when the old url is used', done => {
    agent.get('/videolink').expect('location', '//bvl').expect(301, done)
  })

  it('should redirect to the new support service when the old support url is used', done => {
    agent.get('/content/support').expect('location', '//supportUrl').expect(301, done)
  })

  it('should redirect to the server rendered incentive level page when offenders iep-details url is used', done => {
    agent
      .get('/offenders/ABC123/iep-details')
      .expect('location', `${config.apis.incentives.ui_url}/incentive-reviews/prisoner/ABC123/`)
      .expect(301, done)
  })

  it('should redirect to the server rendered incentive level page when offenders incentive-level-details url is used', done => {
    agent
      .get('/offenders/ABC123/incentive-level-details')
      .expect('location', `${config.apis.incentives.ui_url}/incentive-reviews/prisoner/ABC123/`)
      .expect(301, done)
  })
})
