import {cert, initializeApp} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {MongoClient} from 'mongodb'

const SEED = /^seed-/
const SEED_PASSWORD = 'seedpassword'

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