import {z} from 'zod'
import {getUid} from '../auth'
import {getMongo} from '../db'
import {syncProfile} from '../search/profiles'
import {availabilityInput} from './input'
import {clearAvailability, getAvailability, setAvailability} from './availability'

const noStore = {'Cache-Control': 'private, no-store'}

export const GET = async (req) => {

  try {
    let uid = await getUid(req)
    if (!uid) return Response.json({error: 'Sign in to view your availability.'}, {status: 401})

    let outDoc = await getAvailability(uid)
    return Response.json({availability: outDoc}, {headers: noStore})
  } catch (err) {
    console.error('Reading availability failed.', err)
    return Response.json({error: 'Could not load your availability.'}, {status: 500})
  }
}

export const PUT = async (req) => {

  try {
    let uid = await getUid(req)
    if (!uid) return Response.json({error: 'Sign in to mark yourself available.'}, {status: 401})

    let input = availabilityInput.safeParse(await req.json().catch(() => null))
    if (!input.success) {
      return Response.json(
        {error: 'Choose a game and platform.', fields: z.flattenError(input.error).fieldErrors},
        {status: 400}
      )
    }

    let db = getMongo().db()
    let {gameId, platform} = input.data

    let game = await db.collection('games').findOne({_id: gameId}, {projection: {platforms: 1, modes: 1}})
    if (!game) return Response.json({error: 'Choose a game from the catalog.'}, {status: 400})

    let platforms = game.platforms ?? (game.modes ?? []).flatMap((m) => m.platforms)
    if (!platforms.includes(platform)) {
      return Response.json({error: 'That game is not available on that platform.'}, {status: 400})
    }

    let member = await db.collection('activePartyMembers').findOne({_id: uid}, {projection: {_id: 1}})
    if (member) return Response.json({error: 'Leave your current party before marking yourself available.'}, {status: 409})

    let outDoc = await setAvailability(uid, gameId, platform)
    syncProfile(uid)
    return Response.json({availability: outDoc}, {headers: noStore})
  } catch (err) {
    console.error('Setting availability failed.', err)
    return Response.json({error: 'Could not update your availability.'}, {status: 500})
  }
}

export const DELETE = async (req) => {

  try {
    let uid = await getUid(req)
    if (!uid) return Response.json({error: 'Sign in to change your availability.'}, {status: 401})

    await clearAvailability(uid)
    return new Response(null, {status: 204})
  } catch (err) {
    console.error('Clearing availability failed.', err)
    return Response.json({error: 'Could not clear your availability.'}, {status: 500})
  }
}
