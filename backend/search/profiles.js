import {getMongo} from '../db'
import {ensureIndexes, forgetIndexes, isMissingIndex, PROFILE_INDEX} from './indexes'

const isSearchable = (user) => Boolean(user?.profileComplete && user.profile && user.username)

const formatProfileDoc = (user) => {

  let profile = user.profile

  return {
    username: user.username,
    platforms: profile.platforms ?? [],
    region: profile.region ?? null,
    languages: profile.languages ?? [],
    experience: profile.experience ?? null,
    favoriteGames: profile.favoriteGames ?? []
  }
}

const isMissing = (err) => err?.meta?.statusCode === 404

export const syncProfile = async (uid, refresh = false) => {

  if (typeof uid !== 'string' || uid === '') {
    console.error('Syncing profile to search failed: invalid user ID.', uid)
    return false
  }

  try {
    let es = await ensureIndexes()
    let db = getMongo().db()

    let user = await db.collection('users').findOne({uid})
    if (!isSearchable(user)) {
      await es.delete({index: PROFILE_INDEX, id: uid, refresh}).catch((err) => {
        if (!isMissing(err)) throw err
      })
      return true
    }

    await es.index({index: PROFILE_INDEX, id: uid, document: formatProfileDoc(user), refresh})
    return true
  } catch (err) {
    if (isMissingIndex(err)) forgetIndexes()
    console.error(`Syncing profile ${uid} to search failed.`, err)
    return false
  }
}

export const syncAllProfiles = async (es) => {

  let db = getMongo().db()
  let users = await db.collection('users').find({profileComplete: true}).toArray()
  users = users.filter(isSearchable)

  if (users.length > 0) {
    let operations = users.flatMap((u) => [{index: {_index: PROFILE_INDEX, _id: u.uid}}, formatProfileDoc(u)])
    let res = await es.bulk({operations, refresh: 'wait_for'})
    if (res.errors) throw new Error('Some profiles could not be indexed.')
  }

  await es.deleteByQuery({
    index: PROFILE_INDEX,
    query: {bool: {must_not: {ids: {values: users.map((u) => u.uid)}}}},
    conflicts: 'proceed',
    refresh: true
  })

  return users.length
}

let profilesReady

const ensureProfiles = () => {

  profilesReady ??= (async () => {
    let es = await ensureIndexes()
    await syncAllProfiles(es)
    return es
  })().catch((err) => {
    profilesReady = undefined
    throw err
  })

  return profilesReady
}

const exact = (value) => ({value, case_insensitive: true})

export const matchProfiles = async (uids, filters) => {

  let es = await ensureProfiles()

  let filter = [{ids: {values: uids}}]
  if (filters.region) filter.push({term: {region: exact(filters.region)}})
  if (filters.language) filter.push({term: {languages: exact(filters.language)}})
  if (filters.experience) filter.push({term: {experience: exact(filters.experience)}})

  try {
    let res = await es.search({index: PROFILE_INDEX, size: uids.length, _source: false, query: {bool: {filter}}})
    return new Set(res.hits.hits.map((hit) => hit._id))
  } catch (err) {
    if (isMissingIndex(err)) {
      profilesReady = undefined
      forgetIndexes()
    }
    throw err
  }
}
