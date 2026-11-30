import type { ClientContext, OauthApiClient } from './oauthEnabledClient'

export interface PermissionsApi {
  checkHighProfilePrisonerStatuses(context: ClientContext, prisonerNumbersToCheck: string[]): Promise<Set<string>>
}

export interface HighProfilePrisonerRequest {
  prisonerNumbersToCheck: string[]
}

export interface HighProfilePrisonerResponse {
  highProfilePrisoners: string[]
}

export const permissionsApiFactory = (client: OauthApiClient): PermissionsApi => {
  return {
    async checkHighProfilePrisonerStatuses(
      context: ClientContext,
      prisonerNumbersToCheck: string[],
    ): Promise<Set<string>> {
      if (!prisonerNumbersToCheck || prisonerNumbersToCheck.length === 0) {
        return new Set()
      }
      const response = await client.post<HighProfilePrisonerResponse>(context, '/api/high-profile-prisoners', {
        prisonerNumbersToCheck,
      } satisfies HighProfilePrisonerRequest)
      return new Set(response.body.highProfilePrisoners)
    },
  }
}
