import {getUid} from '../auth'
import {gameIdInput} from './input'
import {getGame} from './catalog'

const privateCache = {'Cache-Control': 'private, max-age=60'}

export const GET = async (req, ctx) => {

  try {
    let uid = await getUid(req)
    if (!uid) return Response.json({error: 'Sign in to view this game.'}, {status: 401})

    let {gameId} = await ctx.params
    let input = gameIdInput.safeParse(gameId)
    if (!input.success) return Response.json({error: 'Invalid game ID.'}, {status: 400})

    let game = await getGame(input.data)
    if (!game) return Response.json({error: 'Game not found.'}, {status: 404})

    return Response.json({game}, {headers: privateCache})
  } catch (err) {
    console.error('Reading game failed.', err)
    return Response.json({error: 'Could not load this game.'}, {status: 500})
  }
}
