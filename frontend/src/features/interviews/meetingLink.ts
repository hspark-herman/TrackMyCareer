import { FORMATS } from './labels'
import type { Interview } from './types'

type Place = Pick<Interview, 'format' | 'place'>

const SERVICES = [
  { name: 'Google Meet', hosts: ['meet.google.com'] },
  { name: 'Zoom', hosts: ['zoom.us', 'zoom.com'] },
  { name: 'Microsoft Teams', hosts: ['teams.microsoft.com', 'teams.live.com'] },
  { name: 'Webex', hosts: ['webex.com'] },
]

/** The address to join a video interview. The place is free text, so it can hold more than a link, or none. */
export function meetingLink({ format, place }: Place): string | null {
  if (format !== 'VIDEO' || !place) return null
  const link = /https?:\/\/\S+/i.exec(place)?.[0] ?? /^[\w-]+(\.[\w-]+)+\/\S*/.exec(place)?.[0]
  if (!link) return null
  const url = /^https?:/i.test(link) ? link : `https://${link}`
  return URL.canParse(url) ? url : null
}

/** Google Meet, 전화 010-1234-5678, or an address. Null when nothing is known. */
export function describePlace({ format, place }: Place): string | null {
  if (!format) return place
  if (format === 'ON_SITE') return place ?? FORMATS.ON_SITE.label
  if (format === 'PHONE') return place ? `${FORMATS.PHONE.label} ${place}` : FORMATS.PHONE.label
  const link = meetingLink({ format, place })
  const host = link && new URL(link).hostname
  const service = SERVICES.find(({ hosts }) => hosts.some((name) => host === name || host?.endsWith(`.${name}`)))
  return service?.name ?? FORMATS.VIDEO.label
}
