export const PLATFORM_NAMES = {
  pc: 'PC',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  switch: 'Nintendo Switch',
  mobile: 'Mobile'
}

export const REGIONS = ['NA', 'SA', 'EU', 'Asia', 'Oceania', 'Middle East', 'Africa']
export const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Portuguese', 'Arabic', 'Hindi', 'Chinese', 'Japanese', 'Korean']
export const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced']

export const platformName = (id) => PLATFORM_NAMES[id] ?? id
