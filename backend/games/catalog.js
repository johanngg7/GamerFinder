import {getMongo} from '../db'
import {canPlayTogether} from './rules'

export {canPlayTogether}

const listProjection = {name: 1, nicknames: 1, cover: 1, genres: 1, platforms: 1}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const listGames = async ({q, genre, platform} = {}) => {

  let games = getMongo().db().collection('games')
  let filter = {}

  if (q) {
    let pattern = new RegExp(escapeRegex(q), 'i')
    filter.$or = [{name: pattern}, {nicknames: pattern}]
  }
  if (genre) filter.genres = genre
  if (platform) filter.platforms = platform

  let [outList, genres] = await Promise.all([
    games.find(filter, {projection: listProjection}).sort({name: 1}).toArray(),
    games.distinct('genres')
  ])

  return {games: outList, genres: genres.sort()}
}

export const getGame = async (gameId) => {

  return getMongo().db().collection('games').findOne({_id: gameId})
}

export const canPlayTogetherById = async (gameId, modeId, platformA, platformB) => {

  return canPlayTogether(await getGame(gameId), modeId, platformA, platformB)
}
