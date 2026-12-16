import {getMongo} from '../db'
import {ensureIndexes, forgetIndexes, GAME_INDEX, isMissingIndex} from './indexes'

const formatGameDoc = (game) => {

  return {
    name: game.name,
    nicknames: game.nicknames ?? [],
    genres: game.genres ?? [],
    themes: game.themes ?? [],
    gameModes: game.gameModes ?? [],
    platforms: game.platforms ?? [],
    cover: game.cover ?? null
  }
}

const formatGameHit = (hit) => {

  let doc = hit._source

  return {
    _id: hit._id,
    name: doc.name,
    nicknames: doc.nicknames,
    platforms: doc.platforms,
    cover: doc.cover
  }
}

export const syncAllGames = async (es) => {

  let db = getMongo().db()
  let games = await db.collection('games').find({}).toArray()

  if (games.length > 0) {
    let operations = games.flatMap((g) => [{index: {_index: GAME_INDEX, _id: g._id}}, formatGameDoc(g)])
    let res = await es.bulk({operations, refresh: 'wait_for'})
    if (res.errors) throw new Error('Some games could not be indexed.')
  }

  await es.deleteByQuery({
    index: GAME_INDEX,
    query: {bool: {must_not: {ids: {values: games.map((g) => g._id)}}}},
    conflicts: 'proceed',
    refresh: true
  })

  return games.length
}

let gamesReady

const ensureGames = () => {

  gamesReady ??= (async () => {
    let es = await ensureIndexes()
    await syncAllGames(es)
    return es
  })().catch((err) => {
    gamesReady = undefined
    throw err
  })

  return gamesReady
}

export const searchGames = async (q, limit) => {

  let es = await ensureGames()

  try {
    let res = await es.search({
      index: GAME_INDEX,
      size: limit,
      query: {
        multi_match: {
          query: q,
          type: 'bool_prefix',
          fields: ['name', 'name._2gram', 'name._3gram', 'nicknames', 'nicknames._2gram', 'nicknames._3gram']
        }
      }
    })
    return res.hits.hits.map(formatGameHit)
  } catch (err) {
    if (isMissingIndex(err)) {
      gamesReady = undefined
      forgetIndexes()
    }
    throw err
  }
}
