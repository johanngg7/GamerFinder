import {Client} from '@elastic/elasticsearch'

let client

export const getElastic = () => {

  let node = process.env.ELASTICSEARCH_URL
  if (!node) throw new Error('ELASTICSEARCH_URL is required.')

  client ??= new Client({node})
  return client
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const waitForElastic = async (tries = 30, delayMs = 2000) => {

  let es = getElastic()

  for (let i = 1; i <= tries; i++) {
    try {
      if (await es.ping()) return es
    } catch (err) {
      if (i === tries) throw err
    }
    await sleep(delayMs)
  }

  throw new Error('Elasticsearch did not start in time.')
}
