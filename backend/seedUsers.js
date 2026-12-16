import {MongoClient} from 'mongodb'

const SEED = /^seed-/

const seedUsers = [
    {
        uid: 'seed-alex',
        email: 'seed-alex@example.com',
        username: 'AlexPlays'
    },
    {
        uid: 'seed-blake',
        email: 'seed-blake@example.com',
        username: 'BlakeFPS'
    },
    {
        uid: 'seed-casey',
        email: 'seed-casey@example.com',
        username: 'CaseyCasual'
    },
    {
        uid: 'seed-drew',
        email: 'seed-drew@example.com',
        username: 'DrewRanked'
    },
    {
        uid: 'seed-emery',
        email: 'seed-emery@example.com',
        username: 'EmeryGG'
    },
    {
        uid: 'seed-finn',
        email: 'seed-finn@example.com',
        username: 'FinnSolo'
    }
]

const buildUserDoc = (seed) => {

    return {
        uid: seed.uid,
        email: seed.email,
        username: seed.username,
        profileComplete: true,
        role: 'user',
        createdAt: new Date()
    }
}

const seedAllUsers = async () => {
    let uri = process.env.MONGODB_URI
    if (!uri) throw new Error('MONGODB_URI is required.')

    let mongo = new MongoClient(uri, {serverSelectionTimeoutMS: 5000})
    let users = mongo.db().collection('users')

    try {
        await users.deleteMany({uid: SEED})
        await users.insertMany(seedUsers.map(buildUserDoc))

        console.log(`Done: ${seedUsers.length} users seeded.`)
    } finally {
        await mongo.close()
    }
}

seedAllUsers().catch((err) => {
    console.error('Seeding users failed.', err)
    process.exitCode = 1
})