export const PLATFORM_NAMES = {
  pc: 'PC',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  switch: 'Nintendo Switch',
  mobile: 'Mobile'
}

export {EXPERIENCE_LEVELS, LANGUAGES, REGIONS} from '@backend/profile/options'

export const platformName = (id) => PLATFORM_NAMES[id] ?? id
