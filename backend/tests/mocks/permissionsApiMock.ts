import type { PermissionsApi } from '../../api/permissionsApi'

// eslint-disable-next-line import/prefer-default-export
export const permissionsApiMock = (): jest.Mocked<PermissionsApi> => ({
  checkHighProfilePrisonerStatuses: jest.fn().mockResolvedValue(new Set()),
})
