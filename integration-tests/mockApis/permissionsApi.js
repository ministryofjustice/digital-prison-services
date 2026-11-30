const { stubFor } = require('./wiremock')

module.exports = {
  stubPermissionsApiHealth: (status = 200) =>
    stubFor({
      request: {
        method: 'GET',
        urlPath: '/permissions/health/ping',
      },
      response: {
        status,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
      },
    }),

  stubCheckHighProfilePrisoners: ({ highProfilePrisoners = [], prisonerNumbersToCheck } = {}) =>
    stubFor({
      request: {
        method: 'POST',
        urlPath: '/permissions/api/high-profile-prisoners',
        bodyPatterns: prisonerNumbersToCheck ? [{ equalToJson: { prisonerNumbersToCheck } }] : [],
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { highProfilePrisoners },
      },
    }),
}
