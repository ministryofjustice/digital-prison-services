import { telemetryMiddleware } from '@ministryofjustice/hmpps-azure-telemetry'
import type { Request, Response } from 'express'

export const getUserTelemetryAttributes = (req: Request, res: Response) => {
  const { username, activeCaseLoad } = res.locals?.user || {}
  if (!username) return {}

  return {
    username,
    activeCaseLoadId: activeCaseLoad?.caseLoadId,
    referer: req.headers?.referer,
  }
}

export default () =>
  telemetryMiddleware.addUserMetadataToTelemetry<Request, Response>({ getAttributes: getUserTelemetryAttributes })
