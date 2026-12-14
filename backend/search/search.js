import {getMongo} from '../db'
import {canPlayTogether} from '../parties/catalog'
import {getAvailablePlayers} from '../availability/availability'
import {ensureIndexes, PARTY_INDEX} from './indexes'

export const getBlockedIds = async (uid) => {

  let db = getMongo().db()

  let blocks = await db.collection('blocks')
    .find({$or: [{blockerId: uid}, {blockedId: uid}]}, {projection: {blockerId: 1, blockedId: 1}})
    .toArray()

  let outList = blocks.map((b) => b.blockerId === uid ? b.blockedId : b.blockerId)
  return [...new Set(outList)]
}

const prefFilter = (field, value) => {

  let term = typeof value === 'string' ? {value, case_insensitive: true} : {value}

  return {
    bool: {
      should: [
        {term: {[`preferences.${field}`]: term}},
        {bool: {must_not: {exists: {field: `preferences.${field}`}}}}
      ],
      minimum_should_match: 1
    }
  }
}

const formatPartyHit = (hit) => {

  let doc = hit._source

  return {
    id: hit._id,
    gameId: doc.gameId,
    modeId: doc.modeId,
    hostId: doc.hostId,
    size: doc.size,
    openSpots: doc.openSpots,
    memberCount: doc.memberIds.length,
    joinablePlatforms: doc.joinablePlatforms,
    description: doc.description,
    preferences: doc.preferences,
    createdAt: doc.createdAt
  }
}

export const searchParties = async (uid, filters, blockedIds) => {

  let es = await ensureIndexes()

  let filter = [
    {term: {gameId: filters.gameId}},
    {term: {status: 'open'}},
    {range: {openSpots: {gt: 0}}}
  ]
  if (filters.platform) filter.push({term: {joinablePlatforms: filters.platform}})
  for (let field of ['region', 'language', 'experience', 'microphone', 'playStyle']) {
    if (filters[field] !== undefined) filter.push(prefFilter(field, filters[field]))
  }

  let mustNot = [{terms: {memberIds: [uid, ...blockedIds]}}]
  let must = filters.q ? [{match: {description: filters.q}}] : []

  let res = await es.search({
    index: PARTY_INDEX,
    size: filters.limit,
    query: {bool: {filter, must, must_not: mustNot}},
    sort: filters.q ? ['_score', {createdAt: 'desc'}] : [{createdAt: 'desc'}]
  })

  return res.hits.hits.map(formatPartyHit)
}

const canPlayAnyMode = (game, a, b) => {

  if (!game?.modes) return false
  return game.modes.some((mode) => canPlayTogether(mode, a, b))
}

export const searchPlayers = async (uid, filters, blockedIds) => {

  let db = getMongo().db()

  let players = await getAvailablePlayers(filters.gameId)
  let hidden = new Set([uid, ...blockedIds])
  players = players.filter((p) => !hidden.has(p.userId))
  if (players.length === 0) return []

  let inParty = await db.collection('activePartyMembers')
    .find({_id: {$in: players.map((p) => p.userId)}}, {projection: {_id: 1}})
    .toArray()
  let busy = new Set(inParty.map((m) => m._id))
  players = players.filter((p) => !busy.has(p.userId))

  if (filters.platform) {
    let game = await db.collection('games').findOne({_id: filters.gameId})
    players = players.filter((p) => canPlayAnyMode(game, filters.platform, p.platform))
  }

  return players.slice(0, filters.limit)
}

export const searchGame = async (uid, filters) => {

  let blockedIds = await getBlockedIds(uid)

  let [parties, players] = await Promise.all([
    searchParties(uid, filters, blockedIds),
    searchPlayers(uid, filters, blockedIds)
  ])

  return {parties, players}
}
