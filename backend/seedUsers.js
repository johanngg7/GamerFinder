import {cert, initializeApp} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {MongoClient} from 'mongodb'

const SEED = /^seed-/
const SEED_PASSWORD = 'seedpassword'

const profile = (platforms, region, languages, experience, gamingUsernames, favoriteGames) => {

    return {platforms, region, languages, experience, gamingUsernames, favoriteGames}
}

const seedUsers = [
    {
        uid: 'seed-alex',
        email: 'seed-alex@example.com',
        username: 'AlexPlays',
        profile: profile(['pc'], 'NA', ['English'], 'Intermediate', {pc: 'AlexPlaysTTV'}, ['apex-legends', 'rocket-league'])
    },
    {
        uid: 'seed-blake',
        email: 'seed-blake@example.com',
        username: 'BlakeFPS',
        profile: profile(['playstation', 'pc'], 'NA', ['English'], 'Advanced', {playstation: 'BlakeFPS_PSN', pc: 'BlakeFPS'}, ['apex-legends', 'overwatch-2'])
    },
    {
        uid: 'seed-casey',
        email: 'seed-casey@example.com',
        username: 'CaseyCasual',
        profile: profile(['switch', 'mobile'], 'NA', ['English', 'Spanish'], 'Beginner', {switch: 'CaseyC', mobile: 'CaseyCasual'}, ['fortnite', 'minecraft', 'among-us'])
    },
    {
        uid: 'seed-drew',
        email: 'seed-drew@example.com',
        username: 'DrewRanked',
        profile: profile(['pc'], 'EU', ['English', 'German'], 'Advanced', {pc: 'DrewRanked#EUW'}, ['valorant', 'league-of-legends'])
    },
    {
        uid: 'seed-emery',
        email: 'seed-emery@example.com',
        username: 'EmeryGG',
        profile: profile(['pc', 'xbox'], 'EU', ['French', 'English'], 'Intermediate', {pc: 'EmeryGG', xbox: 'EmeryGG XB'}, ['valorant', 'helldivers-2'])
    },
    {
        uid: 'seed-finn',
        email: 'seed-finn@example.com',
        username: 'FinnSolo',
        profile: profile(['pc'], 'NA', ['English'], 'Beginner', {pc: 'FinnSolo'}, ['apex-legends', 'dead-by-daylight', 'sea-of-thieves'])
    }
]

const buildUserDoc = (seed) => {

    return {
        uid: seed.uid,
        email: seed.email,
        username: seed.username,
        profileComplete: true,
        role: 'user',
        profile: seed.profile,
        createdAt: new Date(),
        updatedAt: new Date()
    }
}

const addLogins = async () => {

    let projectId = process.env.FIREBASE_PROJECT_ID
    let clientEmail = process.env.FIREBASE_CLIENT_EMAIL
    let privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

    if (!projectId || !clientEmail || !privateKey) {
        console.warn('Firebase keys are not set, so seed users cannot log in.')
        return
    }

    let auth = getAuth(initializeApp({credential: cert({projectId, clientEmail, privateKey})}))

    for (let seed of seedUsers) {
        try {
            await auth.createUser({uid: seed.uid, email: seed.email, password: SEED_PASSWORD, displayName: seed.username})
            console.log(`Created login for ${seed.email}`)
        } catch (err) {
            if (err.code !== 'auth/uid-already-exists') throw err
            await auth.updateUser(seed.uid, {email: seed.email, password: SEED_PASSWORD})
        }
    }

    console.log(`Seed users can log in with password "${SEED_PASSWORD}".`)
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

    await addLogins()
}

seedAllUsers().catch((err) => {
    console.error('Seeding users failed.', err)
    process.exitCode = 1
})