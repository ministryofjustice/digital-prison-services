const activitiesUrl = 'http://activities'
const appointmentsUrl = 'http://activities'

context('Retired whereabouts pages', () => {
  ;[
    ['/manage-prisoner-whereabouts/select-residential-location', `${activitiesUrl}/unlock-list`],
    ['/manage-prisoner-whereabouts/housing-block-results?agencyId=MDI&groupName=1', `${activitiesUrl}/unlock-list`],
    ['/manage-prisoner-whereabouts/prisoners-unaccounted-for', `${activitiesUrl}/unlock-list`],
    ['/manage-prisoner-whereabouts/select-location', `${activitiesUrl}/unlock-list`],
    ['/manage-prisoner-whereabouts/activity-results?date=02/08/2021&period=AM', `${activitiesUrl}/unlock-list`],
    ['/manage-prisoner-whereabouts/attendance-reason-statistics?agencyId=MDI', `${activitiesUrl}/`],
    ['/manage-prisoner-whereabouts/attendance-reason-statistics/suspended', `${activitiesUrl}/`],
    ['/attendance-changes?agencyId=WWI', `${activitiesUrl}/`],
    ['/view-all-appointments', appointmentsUrl],
  ].forEach(([path, destination]) => {
    it(`permanently redirects ${path}`, () => {
      cy.request({ url: path, followRedirect: false }).then(response => {
        expect(response.status).to.equal(301)
        expect(response.headers.location).to.equal(destination)
      })
    })
  })
})
