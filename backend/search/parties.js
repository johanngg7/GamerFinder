import {ObjectId} from 'mongodb'
import {getMongo} from '../db'
import {canPlayTogether, getMode} from '../parties/catalog'
import {waitForElastic} from './elastic'
import {ensureIndexes, forgetIndexes, isMissingIndex, PARTY_INDEX} from './indexes'

const getJoinablePlatforms = (mode, platforms) => {

  if (!mode) return []
  return mode.platforms.filter((p) => platforms.every((m) => canPlayTogether(mode, m, p)))
}

const formatPartyDoc = (party, members, mode) => {

  let platforms = [party.platform, ...members.map((m) => m.platform).filter(Boolean)]

  return {
    gameId: party.gameId,
    modeId: party.modeId,
    hostId: party.hostId,
    memberIds: members.map((m) => m._id),
    status: party.status,
    size: party.size,
    openSpots: party.openSpots,
    joinablePlatforms: party.status === 'open' ? getJoinablePlatforms(mode, platforms) : [],
    description: party.description ?? '',
    preferences: party.preferences ?? {},
    createdAt: party.createdAt,
    updatedAt: party.updatedAt ?? party.createdAt
  }
}

const isConflict = (err) => err?.meta?.statusCode === 409
const isMissing = (err) => err?.meta?.statusCode === 404

const toObjectId = (partyId) => {

  if (partyId instanceof ObjectId) return partyId
  if (typeof partyId === 'string' && /^[0-9a-f]{24}$/i.test(partyId)) return new ObjectId(partyId)
  return null
}

export const syncParty = async (partyId, refresh = false) => {

  let Tid = toObjectId(partyId)
  if (!Tid) {
    console.error('Syncing party to search failed: invalid party ID.', partyId)
    return false
  }

  let id = Tid.toHexString()

  try {
    let es = await ensureIndexes()
    let db = getMongo().db()

    let party = await db.collection('parties').findOne({_id: Tid})
    if (!party) {
      await es.delete({index: PARTY_INDEX, id, refresh}).catch((err) => {
        if (!isMissing(err)) throw err
      })
      return true
    }

    let members = await db.collection('activePartyMembers').find({partyId: Tid}).toArray()
    let mode = await getMode(party.gameId, party.modeId)
    let doc = formatPartyDoc(party, members, mode)

    await es.index({
      index: PARTY_INDEX,
      id,
      document: doc,
      version: new Date(doc.updatedAt).getTime(),
      version_type: 'external_gte',
      refresh
    })
    return true
  } catch (err) {
    if (isConflict(err)) return true
    if (isMissingIndex(err)) forgetIndexes()
    console.error(`Syncing party ${id} to search failed.`, err)
    return false
  }
}

export const syncAllParties = async () => {

  await waitForElastic()

  let db = getMongo().db()
  let ids = await db.collection('parties').find({}, {projection: {_id: 1}}).toArray()

  let failed = 0
  for (let {_id} of ids) {
    if (!(await syncParty(_id))) failed++
  }

  return {total: ids.length, failed}
}
