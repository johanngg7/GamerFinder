import crypto from 'node:crypto'
import {getRedis} from '../availability/redis.js'

const TOKEN_KEY = 'igdb:token'
const CACHE_TTL = 60 * 60 * 24
const IMAGE_BASE = 'https://images.igdb.com/igdb/image/upload'

const cacheKey = (endpoint, body) => `igdb:cache:${endpoint}:${crypto.createHash('sha1').update(body).digest('hex')}`

const getCredentials = () => {

  let clientId = process.env.IGDB_CLIENT_ID
  let clientSecret = process.env.IGDB_CLIENT_SECRET
  if (!clientId || !clientSecret) throw new Error('IGDB_CLIENT_ID and IGDB_CLIENT_SECRET are required.')

  return {clientId, clientSecret}
}

const getToken = async (refresh = false) => {

  let redis = await getRedis()
  if (!refresh) {
    let cached = await redis.get(TOKEN_KEY)
    if (cached) return cached
  }

  let {clientId, clientSecret} = getCredentials()
  let url = new URL('https://id.twitch.tv/oauth2/token')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('client_secret', clientSecret)
  url.searchParams.set('grant_type', 'client_credentials')

  let res = await fetch(url, {method: 'POST'})
  if (!res.ok) throw new Error(`IGDB token request failed with status ${res.status}.`)

  let body = await res.json()
  await redis.set(TOKEN_KEY, body.access_token, {expiration: {type: 'EX', value: Math.max(60, body.expires_in - 300)}})

  return body.access_token
}

const callIgdb = async (endpoint, body, token) => {

  let {clientId} = getCredentials()

  return fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'text/plain'
    },
    body
  })
}

export const igdbQuery = async (endpoint, body) => {

  if (!/^[a-z_]+$/.test(endpoint)) throw new Error('Invalid IGDB endpoint.')

  let redis = await getRedis()
  let key = cacheKey(endpoint, body)

  let cached = await redis.get(key)
  if (cached) return JSON.parse(cached)

  let res = await callIgdb(endpoint, body, await getToken())
  if (res.status === 401) res = await callIgdb(endpoint, body, await getToken(true))
  if (!res.ok) throw new Error(`IGDB ${endpoint} request failed with status ${res.status}.`)

  let outList = await res.json()
  await redis.set(key, JSON.stringify(outList), {expiration: {type: 'EX', value: CACHE_TTL}})

  return outList
}

export const coverUrl = (imageId, size = 't_cover_big') => imageId ? `${IMAGE_BASE}/${size}/${imageId}.jpg` : null
