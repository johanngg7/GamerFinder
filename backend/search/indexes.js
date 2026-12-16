import {waitForElastic} from './elastic'

export const PARTY_INDEX = 'parties'
export const GAME_INDEX = 'games'
export const PROFILE_INDEX = 'profiles'

const settings = {number_of_shards: 1, number_of_replicas: 0}

const partyMappings = {
  dynamic: 'strict',
  properties: {
    gameId: {type: 'keyword'},
    modeId: {type: 'keyword'},
    hostId: {type: 'keyword'},
    memberIds: {type: 'keyword'},
    status: {type: 'keyword'},
    size: {type: 'integer'},
    openSpots: {type: 'integer'},
    joinablePlatforms: {type: 'keyword'},
    description: {type: 'text'},
    preferences: {
      properties: {
        region: {type: 'keyword'},
        language: {type: 'keyword'},
        experience: {type: 'keyword'},
        microphone: {type: 'boolean'},
        playStyle: {type: 'keyword'}
      }
    },
    createdAt: {type: 'date'},
    updatedAt: {type: 'date'}
  }
}

const gameMappings = {
  dynamic: 'strict',
  properties: {
    name: {type: 'search_as_you_type'},
    nicknames: {type: 'search_as_you_type'},
    genres: {type: 'keyword'},
    themes: {type: 'keyword'},
    gameModes: {type: 'keyword'},
    platforms: {type: 'keyword'},
    cover: {type: 'keyword', index: false}
  }
}

const profileMappings = {
  dynamic: 'strict',
  properties: {
    username: {type: 'search_as_you_type'},
    platforms: {type: 'keyword'},
    region: {type: 'keyword'},
    languages: {type: 'keyword'},
    experience: {type: 'keyword'},
    favoriteGames: {type: 'keyword'}
  }
}

const allIndexes = [
  {index: PARTY_INDEX, mappings: partyMappings},
  {index: GAME_INDEX, mappings: gameMappings},
  {index: PROFILE_INDEX, mappings: profileMappings}
]

const createIndex = async (es, index, mappings) => {

  if (await es.indices.exists({index})) return

  try {
    await es.indices.create({index, settings, mappings})
  } catch (err) {
    if (err?.meta?.body?.error?.type === 'resource_already_exists_exception') return
    throw err
  }
}

let ready

export const isMissingIndex = (err) => err?.meta?.body?.error?.type === 'index_not_found_exception'

export const forgetIndexes = () => {
  ready = undefined
}

export const ensureIndexes = () => {

  ready ??= (async () => {
    let es = await waitForElastic(2, 500)
    for (let {index, mappings} of allIndexes) await createIndex(es, index, mappings)
    return es
  })().catch((err) => {
    ready = undefined
    throw err
  })

  return ready
}
