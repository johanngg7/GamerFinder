import {authFetch} from '@/lib/authFetch'

export const fetchJson = async (url, fallback, init) => {

  let res = await authFetch(url, init)
  if (res.status === 204) return null

  let data = await res.json().catch(() => null)
  if (!res.ok || !data) {
    let err = new Error(data?.error ?? fallback)
    err.status = res.status
    throw err
  }

  return data
}
