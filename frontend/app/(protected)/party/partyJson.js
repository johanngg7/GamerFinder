import {authFetch} from '@/lib/authFetch'

export async function partyJson(url, options) {
  const response = await authFetch(url, options)
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.error || 'Could not reach the party service.')
  return data
}
