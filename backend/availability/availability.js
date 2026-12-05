import {getRedis} from './redis'

export const AVAILABILITY_TTL = 90

const userKey = (uid) => `availability:user:${uid}`
const gameKey = (gameId) => `availability:game:${gameId}`

const formatAvailability = (uid, doc) => {

  return {
    userId: uid,
    gameId: doc.gameId,
    platform: doc.platform,
    since: doc.since,
    expiresAt: doc.expiresAt
  }
}

export const getAvailability = async (uid) => {

  let redis = await getRedis()

  let raw = await redis.get(userKey(uid))
  if (!raw) return null

  return formatAvailability(uid, JSON.parse(raw))
}

export const setAvailability = async (uid, gameId, platform) => {

  let redis = await getRedis()
  let old = await getAvailability(uid)

  let now = Date.now()
  let expiresAt = now + AVAILABILITY_TTL * 1000
  let since = old && old.gameId === gameId && old.platform === platform ? old.since : new Date(now).toISOString()
  let outDoc = {gameId, platform, since, expiresAt: new Date(expiresAt).toISOString()}

  let tx = redis.multi()
  if (old && old.gameId !== gameId) tx.zRem(gameKey(old.gameId), uid)
  tx.set(userKey(uid), JSON.stringify(outDoc), {expiration: {type: 'EX', value: AVAILABILITY_TTL}})
  tx.zAdd(gameKey(gameId), {score: expiresAt, value: uid})
  await tx.exec()

  return formatAvailability(uid, outDoc)
}

export const clearAvailability = async (uid) => {

  let redis = await getRedis()
  let old = await getAvailability(uid)
  if (!old) return false

  await redis.multi()
    .del(userKey(uid))
    .zRem(gameKey(old.gameId), uid)
    .exec()

  return true
}

export const findAvailablePlatform = async (userId, gameId) => {

  let doc = await getAvailability(userId)
  if (!doc || doc.gameId !== gameId) return null

  return doc.platform
}

export const getAvailablePlayers = async (gameId) => {

  let redis = await getRedis()
  let now = Date.now()

  await redis.zRemRangeByScore(gameKey(gameId), '-inf', now)
  let uids = await redis.zRange(gameKey(gameId), now, '+inf', {BY: 'SCORE'})
  if (uids.length === 0) return []

  let raws = await redis.mGet(uids.map(userKey))

  let outList = []
  uids.forEach((uid, i) => {
    if (!raws[i]) return
    let doc = JSON.parse(raws[i])
    if (doc.gameId === gameId) outList.push(formatAvailability(uid, doc))
  })

  return outList
}
