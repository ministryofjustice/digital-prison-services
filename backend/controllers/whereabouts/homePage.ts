import { hasAnyRole } from '../../shared/permissions'
import config from '../../config'

const {
  app: { covidUnitsEnabled },
  apis: { activities, appointments },
} = config

type TaskType = {
  id: string
  heading: string
  href: string
  description: string
  enabled: (args: { roles: string[] }) => boolean
}

const isEnabled = (): boolean => true

export const whereaboutsTasks: TaskType[] = [
  {
    id: 'view-people-due-to-leave',
    heading: 'People due to leave',
    description: 'View people due to leave this establishment for court appearances, transfers or being released.',
    href: '/manage-prisoner-whereabouts/scheduled-moves',
    enabled: isEnabled,
  },
  {
    id: 'view-covid-units',
    heading: 'View COVID units',
    description: 'View who is in each COVID unit in your establishment.',
    href: '/current-covid-units',
    enabled: ({ roles }) => covidUnitsEnabled && hasAnyRole(['PRISON'], roles),
  },
  {
    id: 'view-bulk-appointments',
    heading: 'Add bulk appointments',
    description: 'Upload a spreadsheet to add appointments for multiple people.',
    href: '/bulk-appointments/need-to-upload-file',
    enabled: ({ roles }) => hasAnyRole(['BULK_APPOINTMENTS'], roles),
  },
  {
    id: 'video-conferencing-schedule',
    heading: 'Video link daily schedule',
    description: 'View official video link bookings for a VCC, PCVL, or legal visits area, and print off schedules.',
    href: config.app.videoConferenceScheduleUrl,
    enabled: isEnabled,
  },
]

export default ({ oauthApi }: any) => {
  const index = async (req, res) => {
    const { activeCaseLoadId } = req.session.userDetails
    const userRoles = oauthApi.userRoles(res.locals)

    if (
      activities.enabled_prisons.split(',').includes(activeCaseLoadId) &&
      appointments.enabled_prisons.split(',').includes(activeCaseLoadId)
    ) {
      return res.redirect('/')
    }

    const roles = userRoles.map((userRole) => userRole.roleCode)

    return res.render('whereabouts/whereaboutsHomepage.njk', {
      tasks: whereaboutsTasks.filter((task) => task.enabled({ roles })).map(({ enabled, ...task }) => task),
    })
  }

  return {
    index,
  }
}
