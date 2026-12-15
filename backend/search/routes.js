import {z} from 'zod'
import {getUid} from '../auth'
import {searchInput} from './input'
import {searchGame} from './search'

export const GET = async (req) => {

  try {
    let uid = await getUid(req)
    if (!uid) return Response.json({error: 'Sign in to search for players and parties.'}, {status: 401})

    let params = Object.fromEntries(new URL(req.url).searchParams)
    let input = searchInput.safeParse(params)
    if (!input.success) {
      return Response.json(
        {error: 'Invalid search filters.', fields: z.flattenError(input.error).fieldErrors},
        {status: 400}
      )
    }

    let outDoc = await searchGame(uid, input.data)
    return Response.json(outDoc, {headers: {'Cache-Control': 'private, no-store'}})
  } catch (err) {
    console.error('Search failed.', err)
    return Response.json({error: 'Could not run the search.'}, {status: 500})
  }
}
