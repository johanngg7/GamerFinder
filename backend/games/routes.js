import {z} from 'zod'
import {getUid} from '../auth'
import {gameListInput} from './input'
import {listGames} from './catalog'

const privateCache = {'Cache-Control': 'private, max-age=60'}

export const GET = async (req) => {

  try {
    let uid = await getUid(req)
    if (!uid) return Response.json({error: 'Sign in to browse games.'}, {status: 401})

    let params = [...new URL(req.url).searchParams].filter(([, value]) => value.trim() !== '')
    let input = gameListInput.safeParse(Object.fromEntries(params))
    if (!input.success) {
      return Response.json(
        {error: 'Check your search and filters.', fields: z.flattenError(input.error).fieldErrors},
        {status: 400}
      )
    }

    let outDoc = await listGames(input.data)
    return Response.json(outDoc, {headers: privateCache})
  } catch (err) {
    console.error('Listing games failed.', err)
    return Response.json({error: 'Could not load games.'}, {status: 500})
  }
}
