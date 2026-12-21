import asyncMiddleware from '../middleware/asyncHandler'
import getContextWithClientTokenAndRoles from './prisonerProfile/prisonerProfileContext'
import contextProperties from '../contextProperties'

export const factory = ({
  offenderLoader,
  csvParserService,
  caseNotesApi,
  prisonApi,
}) => {
  const uploadOffenders = asyncMiddleware(async (req, res) => {
    const { file } = req.files
    const { agencyId } = req.params

    csvParserService
      .loadAndParseCsvFile(file)
      .then(async fileContent => {
        const viewModel = await offenderLoader.loadFromCsvContent(res.locals, fileContent, agencyId)
        res.json(viewModel)
      })
      .catch(error => {
        res.status(400)
        res.send(error.message)
        res.end()
      })
  })

  const bulkAppointmentsCsvTemplate = asyncMiddleware(async (req, res) => {
    res.setHeader('Content-disposition', 'attachment; filename=offenders-for-appointments.csv')
    res.set('Content-Type', 'text/csv')
    res.status(200).send(`Prison number\n,\n`)
    res.end()
  })

  const getCaseNote = asyncMiddleware(async (req, res) => {
    const { offenderNumber, caseNoteId } = req.params
    const { context } = await getContextWithClientTokenAndRoles({
      res,
      req,
      oauthApi: null,
      systemOauthClient: null,
    })

    const prisonerDetails = await prisonApi.getDetails(res.locals, offenderNumber)
    if (prisonerDetails?.agencyId) {
      contextProperties.setCustomRequestHeaders(context, { CaseloadId: prisonerDetails.agencyId })
    }

    const caseNote = await caseNotesApi.getCaseNote(context, offenderNumber, caseNoteId)

    const translateToFirstLast = lastNameFirstName => {
      if (!lastNameFirstName) return ''
      if (!lastNameFirstName.includes(',')) return lastNameFirstName
      const reversed = lastNameFirstName.split(',').reverse()
      return `${reversed[0].trim()}, ${reversed[1].trim()}`
    }

    res.json({
      ...caseNote,
      authorName: translateToFirstLast(caseNote.authorName),
    })
  })

  return {
    uploadOffenders,
    bulkAppointmentsCsvTemplate,
    getCaseNote,
  }
}

export default {
  factory,
}
