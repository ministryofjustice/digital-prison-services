import express from 'express'
import config from './config'

const router = express.Router()

export default () => {
  // Register each path separately: an array of paths is reported to telemetry as one comma-joined http.route
  const redirectEach = (paths: string[], handler: express.RequestHandler) =>
    paths.forEach(path => router.get(path, handler))

  redirectEach(
    [
      '/manage-prisoner-whereabouts/select-residential-location',
      '/manage-prisoner-whereabouts/prisoners-unaccounted-for',
      '/manage-prisoner-whereabouts/select-location',
      '/manage-prisoner-whereabouts/activity-results',
      '/manage-prisoner-whereabouts/housing-block-results',
    ],
    (req, res) => res.redirect(301, `${config.apis.activities.url}/unlock-list`),
  )

  redirectEach(
    [
      '/manage-prisoner-whereabouts/attendance-reason-statistics',
      '/manage-prisoner-whereabouts/attendance-reason-statistics/*',
      '/attendance-changes',
    ],
    (req, res) => res.redirect(301, `${config.apis.activities.url}/`),
  )

  router.get('/view-all-appointments', (req, res) => res.redirect(301, config.apis.appointments.url))

  router.get('/add-bulk-appointments', (req, res) => res.redirect(301, '/bulk-appointments/need-to-upload-file'))

  router.get('/content/support', (req, res) => res.redirect(301, config.app.supportUrl))

  router.get('/offenders/:offenderNo', (req, res) => res.redirect(301, `/prisoner/${req.params.offenderNo}`))

  router.get('/offenders/:offenderNo/quick-look', (req, res) => res.redirect(301, `/prisoner/${req.params.offenderNo}`))

  redirectEach(['/offenders/:offenderNo/iep-details', '/offenders/:offenderNo/incentive-level-details'], (req, res) =>
    res.redirect(301, `${config.apis.incentives.ui_url}/incentive-reviews/prisoner/${req.params.offenderNo}/`),
  )

  router.get('/prisoner/:offenderNo/incentive-level-details', (req, res) =>
    res.redirect(301, `${config.apis.incentives.ui_url}/incentive-reviews/prisoner/${req.params.offenderNo}`),
  )

  router.get('/prisoner/:offenderNo/incentive-level-details/change-incentive-level', (req, res) =>
    res.redirect(
      301,
      `${config.apis.incentives.ui_url}/incentive-reviews/prisoner/${req.params.offenderNo}/change-incentive-level`,
    ),
  )

  router.get('/videolink', (req, res) => {
    res.redirect(301, config.apis.bookVideoLink.url)
  })

  return router
}
