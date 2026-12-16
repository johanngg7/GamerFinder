import {Client} from '@elastic/elasticsearch'
import {MongoClient, ObjectId} from 'mongodb'
import {canPlayTogether} from '../games/rules.js'
import {seedGames} from '../games/seedGames.js'

const SEED = /^seed-/
const SEARCH_INDEX = 'parties'

const member = (uid, platform) => {

    return {uid, platform}
}

const seedParties = [
    {
        gameId: 'apex-legends',
        modeId: 'trios',
        size: 3,
        host: member('seed-alex', 'pc'),
        members: [
        member('seed-blake', 'playstation')
        ],
        description: 'Chill trios, need one more',
        preferences: {region: 'NA', playStyle: 'casual', microphone: true}
    },
    {
        gameId: 'fortnite',
        modeId: 'squads',
        size: 4,
        host: member('seed-casey', 'switch'),
        members: [],
        description: 'Squads, any platform',
        preferences: {region: 'NA', playStyle: 'casual'}
    },
    {
        gameId: 'valorant',
        modeId: 'competitive',
        size: 2,
        host: member('seed-drew', 'pc'),
        members: [
        member('seed-emery', 'pc')
        ],
        description: 'Full duo',
        preferences: {region: 'EU', playStyle: 'competitive'}
    }
]

const buildPartyDoc = (seed, _id) => {
    
    return {
        _id,
        gameId: seed.gameId,
        modeId: seed.modeId,
        platform: seed.host.platform,
        size: seed.size,
        openSpots: seed.size - 1 - seed.members.length,
        status: 'open',
        hostId: seed.host.uid,
        description: seed.description,
        preferences: seed.preferences,
        createdAt: new Date()
    }
}

const buildMemberDocs = (seed, partyId) => {

    return [seed.host, ...seed.members].map((m) => ({_id: m.uid, partyId, platform: m.platform}))
}

const getJoinablePlatforms = (seed) => {

    let game = seedGames.find((g) => g._id === seed.gameId)
    let mode = game?.modes.find((m) => m.id === seed.modeId)
    if (!mode) return []

    let platforms = [seed.host, ...seed.members].map((m) => m.platform)
    return mode.platforms.filter((p) => platforms.every((m) => canPlayTogether(game, seed.modeId, m, p)))
}

const buildSearchDoc = (seed, party) => {

    return {
        gameId: party.gameId,
        modeId: party.modeId,
        hostId: party.hostId,
        memberIds: [seed.host, ...seed.members].map((m) => m.uid),
        status: party.status,
        size: party.size,
        openSpots: party.openSpots,
        joinablePlatforms: getJoinablePlatforms(seed),
        description: party.description,
        preferences: party.preferences,
        createdAt: party.createdAt,
        updatedAt: party.createdAt
    }
}

const addMissingGames = async (db) => {

    for (let game of seedGames) {
        await db.collection('games').updateOne(
        {_id: game._id},
        {$setOnInsert: {
            name: game.name,
            nicknames: game.nicknames,
            modes: game.modes,
            platforms: [...new Set(game.modes.flatMap((m) => m.platforms))],
            createdAt: new Date()
        }},
        {upsert: true}
        )
    }
}

const addToSearch = async (searchDocs) => {

    let url = process.env.ELASTICSEARCH_URL
    if (!url) {
        console.warn('ELASTICSEARCH_URL is not set, so the parties were not added to search.')
        return
    }

    let es = new Client({node: url})

    try {
        if (!(await es.indices.exists({index: SEARCH_INDEX}))) {
            console.warn('The search index does not exist yet. Run one search on the Search page, then run this again.')
            return
        }

        await es.deleteByQuery({index: SEARCH_INDEX, query: {prefix: {hostId: 'seed-'}}, refresh: true})
        for (let {id, doc} of searchDocs) {
            await es.index({index: SEARCH_INDEX, id, document: doc, refresh: true})
        }
        console.log(`Added ${searchDocs.length} parties to search.`)
    } finally {
        await es.close()
    }
}

const seedAllParties = async () => {

    let uri = process.env.MONGODB_URI
    if (!uri) throw new Error('MONGODB_URI is required.')

    let mongo = new MongoClient(uri, {serverSelectionTimeoutMS: 5000})
    let db = mongo.db()
    let searchDocs = []

    try {
        await db.collection('parties').deleteMany({hostId: SEED})
        await db.collection('activePartyMembers').deleteMany({_id: SEED})
        await addMissingGames(db)

        for (let seed of seedParties) {
        let partyId = new ObjectId()
        let party = buildPartyDoc(seed, partyId)
        await db.collection('parties').insertOne(party)
        await db.collection('activePartyMembers').insertMany(buildMemberDocs(seed, partyId))
        searchDocs.push({id: partyId.toHexString(), doc: buildSearchDoc(seed, party)})
        console.log(`Seeded ${seed.gameId} party hosted by ${seed.host.uid}`)
        }

        console.log(`Done: ${seedParties.length} parties seeded.`)
    } finally {
        await mongo.close()
    }

    await addToSearch(searchDocs)
}

seedAllParties().catch((err) => {
    console.error('Seeding parties failed.', err)
    process.exitCode = 1
})