import {useCallback, useEffect, useState} from 'react'
import {fetchJson} from './fetchJson'

const REFRESH_MS = 30000

const isRejected = (err) => err.status === 400 || err.status === 409

const putAvailability = (gameId, platform) => {

  return fetchJson('/api/availability', 'Could not update your availability.', {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({gameId, platform})
  })
}

const findGameName = async (gameId) => {

  try {
    let data = await fetchJson(`/api/games/${gameId}`, 'Could not load the game.')
    return data.game.name
  } catch {
    return gameId
  }
}

export const useAvailability = (currentUser) => {
  const [status, setStatus] = useState(undefined)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!currentUser) return
    let ignore = false

    fetchJson('/api/availability', 'Could not load your availability.')
      .then(async (data) => {
        let doc = data.availability
        if (doc) doc = {...doc, gameName: await findGameName(doc.gameId)}
        if (!ignore) setStatus(doc)
      })
      .catch((err) => {
        console.error('Loading availability failed.', err)
        if (!ignore) setStatus(null)
      })

    return () => {
      ignore = true
    }
  }, [currentUser])

  const gameId = status?.gameId
  const platform = status?.platform

  const refresh = useCallback(async () => {
    try {
      let data = await putAvailability(gameId, platform)
      setStatus((old) => ({...data.availability, gameName: old?.gameName}))
    } catch (err) {
      console.error('Refreshing availability failed.', err)
      if (isRejected(err)) {
        setStatus(null)
        setNotice(err.message)
      }
    }
  }, [gameId, platform])

  useEffect(() => {
    if (!gameId) return

    let timer = setInterval(() => {
      if (document.visibilityState === 'visible') refresh()
    }, REFRESH_MS)

    const handleVisible = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        let data = await fetchJson('/api/availability', 'Could not load your availability.')
        if (data.availability?.gameId === gameId) return refresh()
        setStatus(null)
        setNotice('Your availability expired while you were away.')
      } catch (err) {
        console.error('Checking availability failed.', err)
      }
    }

    document.addEventListener('visibilitychange', handleVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisible)
    }
  }, [gameId, refresh])

  const markAvailable = async (game, platformId) => {
    setBusy(true)
    setNotice('')
    try {
      let data = await putAvailability(game._id, platformId)
      setStatus({...data.availability, gameName: game.name})
    } catch (err) {
      console.error('Marking availability failed.', err)
      setNotice(isRejected(err) ? err.message : 'Could not mark you as available. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const stopAvailable = async () => {
    setBusy(true)
    setNotice('')
    try {
      await fetchJson('/api/availability', 'Could not clear your availability.', {method: 'DELETE'})
      setStatus(null)
    } catch (err) {
      console.error('Clearing availability failed.', err)
      setNotice('Could not stop your availability. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return {status, notice, busy, markAvailable, stopAvailable}
}
