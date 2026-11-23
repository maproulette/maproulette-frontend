import { DEFAULT_OVERPASS_URL } from '@/api/overpass'
import type { UserProperties } from '@/types/User'
import { getAppSetting, withAppSetting } from './userProperties'

const APP_ID = 'mr4'
const KEY = 'overpassUrl'

export const overpassUrl = (properties: UserProperties | null | undefined): string => {
  const saved = getAppSetting(properties, APP_ID, KEY)
  return typeof saved === 'string' && saved ? saved : DEFAULT_OVERPASS_URL
}

export const withOverpassUrl = (
  properties: UserProperties | null | undefined,
  url: string
): UserProperties => withAppSetting(properties, APP_ID, KEY, url)
