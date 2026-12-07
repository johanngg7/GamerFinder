import {createClient} from 'redis'

let client
let connecting

export const getRedis = async () => {

  let url = process.env.REDIS_URL
  if (!url) throw new Error('REDIS_URL is required.')

  if (!client) {
    client = createClient({url})
    client.on('error', (err) => console.error('Redis client error.', err))
  }

  if (!client.isOpen) {
    connecting ??= client.connect().finally(() => {
      connecting = undefined
    })
    await connecting
  }

  return client
}
