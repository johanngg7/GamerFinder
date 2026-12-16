import {z} from 'zod'
import {getUid} from '../auth'
import {gameSearchInput} from './input'
import {searchGames} from './games'

export const GET = async (req) => {

  try {
    let uid = await getUid(req)
    if (!uid) return Response.json({error: 'Sign in to search for games.'}, {status: 401})

    let params = Object.fromEntries(new URL(req.url).searchParams)
    let input = gameSearchInput.safeParse(params)
    if (!input.success) {
      return Response.json(
        {error: 'Type a game name to search.', fields: z.flattenError(input.error).fieldErrors},
        {status: 400}
      )
    }

    let games = await searchGames(input.data.q, input.data.limit)
    return Response.json({games}, {headers: {'Cache-Control': 'private, no-store'}})
  } catch (err) {
    console.error('Game search failed.', err)
    return Response.json({error: 'Could not search for games.'}, {status: 500})
  }
}
