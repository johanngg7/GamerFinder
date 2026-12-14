import {MongoClient} from 'mongodb'
import {getRedis} from '../availability/redis.js'
import {findSeedProblems} from './checkSeed.js'
import {coverUrl, igdbQuery} from './igdb.js'
import {seedGames} from './seedGames.js'

const FIELDS = 'fields id,name,slug,summary,cover.image_id,genres.name,themes.name,game_modes.name,platforms.name;'

const names = (list) => (list ?? []).map((item) => item.name).sort()

const findIgdbGame = async (seed) => {

  let [bySlug] = await igdbQuery('games', `${FIELDS} where slug = "${seed.igdbSlug}"; limit 1;`)
  if (bySlug) return bySlug

  let [bySearch] = await igdbQuery('games', `search "${seed.name}"; ${FIELDS} limit 1;`)
  return bySearch ?? null
}

const buildGameDoc = (seed, igdb) => {

  return {
    name: seed.name,
    nicknames: seed.nicknames,
    platforms: [...new Set(seed.modes.flatMap((m) => m.platforms))],
    modes: seed.modes,
    igdbId: igdb?.id ?? null,
    igdbSlug: igdb?.slug ?? seed.igdbSlug,
    summary: igdb?.summary ?? '',
    cover: coverUrl(igdb?.cover?.image_id),
    genres: names(igdb?.genres),
    themes: names(igdb?.themes),
    gameModes: names(igdb?.game_modes),
    igdbPlatforms: names(igdb?.platforms),
    updatedAt: new Date()
  }
}

const importGames = async () => {

  let problems = findSeedProblems()
  if (problems.length > 0) throw new Error(`Seed data has problems. Run npm run games:check.\n${problems.join('\n')}`)

  let uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is required.')

  let mongo = new MongoClient(uri, {serverSelectionTimeoutMS: 5000})
  let games = mongo.db().collection('games')
  let missing = []

  try {
    for (let seed of seedGames) {
      let igdb = await findIgdbGame(seed)
      if (!igdb) missing.push(seed._id)
      else if (igdb.slug !== seed.igdbSlug) console.warn(`${seed._id}: matched "${igdb.name}" (${igdb.slug}) by name search.`)

      await games.updateOne(
        {_id: seed._id},
        {$set: buildGameDoc(seed, igdb), $setOnInsert: {createdAt: new Date()}},
        {upsert: true}
      )
      console.log(`Imported ${seed._id}`)
    }

    await games.createIndex({genres: 1})
    await games.createIndex({platforms: 1})

    console.log(`Done: ${seedGames.length} games imported.`)
    if (missing.length > 0) console.warn(`Not found on IGDB, saved without cover or genres: ${missing.join(', ')}`)
  } finally {
    await mongo.close()
    let redis = await getRedis()
    await redis.close()
  }
}

importGames().catch((err) => {
  console.error('Importing games failed.', err)
  process.exitCode = 1
})
