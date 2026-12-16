'use client'

import {useEffect, useState} from 'react'
import {redirect} from 'next/navigation'
import {useAuth} from '@/lib/AuthContext'
import {authFetch} from '@/lib/authFetch'
import PartyResult from './PartyResult'
import PlayerResult from './PlayerResult'
import SearchFilters from './SearchFilters'
import styles from './search.module.css'

const blankFilters = {
  gameId: '',
  platform: '',
  region: '',
  language: '',
  experience: '',
  microphone: '',
  playStyle: ''
}

const fetchJson = async (url, fallback) => {

  let res = await authFetch(url)
  let data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error ?? fallback)

  return data
}

function SearchPage() {
  const {currentUser} = useAuth()
  const [games, setGames] = useState(null)
  const [gamesError, setGamesError] = useState('')
  const [filters, setFilters] = useState(blankFilters)
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!currentUser) return
    let ignore = false

    fetchJson('/api/games', 'Could not load games.')
      .then((data) => {
        if (!ignore) setGames(data.games)
      })
      .catch((err) => {
        console.error('Loading games failed.', err)
        if (!ignore) setGamesError('Could not load games. Please refresh the page to try again.')
      })

    return () => {
      ignore = true
    }
  }, [currentUser])

  const handleChange = (name, value) => {
    if (name !== 'gameId') {
      setFilters({...filters, [name]: value})
      return
    }

    let game = games.find((g) => g._id === value)
    let platform = game?.platforms.includes(filters.platform) ? filters.platform : ''
    setFilters({...filters, gameId: value, platform})
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResults(null)

    let filled = Object.entries(filters).filter(([, value]) => value !== '')
    let gameName = games.find((g) => g._id === filters.gameId).name

    try {
      let data = await fetchJson(`/api/search?${new URLSearchParams(filled)}`, 'Could not run the search.')
      const [friends, currentParty] = await Promise.all([
        fetchJson('/api/friends', 'Could not load friends.').catch(() => null),
        fetchJson('/api/parties/me', 'Could not load the party.').catch(() => null)
      ])
      const party = currentParty?.party
      const isHost = party?.hostId === currentUser.uid
      const sameGame = party?.gameId === filters.gameId
      const isOnlyMember = party && party.openSpots === party.size - 1
      const canInvite = isHost && sameGame && isOnlyMember
      const partyId = canInvite ? party.id : null
      setResults({...data, gameName, friends, partyId})
    } catch (err) {
      console.error('Search failed.', err)
      setError('Could not run the search. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!currentUser) redirect('/auth/login')

  return (
    <div>
      <h1>Find a party</h1>

      {gamesError && <p className='field-error' role='alert'>{gamesError}</p>}
      {!games && !gamesError && <p className='muted' role='status'>Loading games...</p>}
      {games?.length === 0 && <p className='muted'>There are no games in the catalog yet.</p>}
      {games?.length > 0 && (
        <SearchFilters games={games} filters={filters} loading={loading} onChange={handleChange} onSubmit={handleSubmit} />
      )}

      {loading && <p className='muted' role='status'>Searching...</p>}
      {error && <p className='field-error' role='alert'>{error}</p>}

      {results && (
        <>
          <section className={styles.section}>
            <h2>Open parties for {results.gameName}</h2>
            {results.parties.length === 0 && <p className='muted'>No open parties match. Try removing a filter.</p>}
            <div className={styles.results}>
              {results.parties.map((party) => <PartyResult key={party.id} party={party} />)}
            </div>
          </section>

          <section className={styles.section}>
            <h2>Available players for {results.gameName}</h2>
            <p className='muted'>Only the game and platform filters apply to players for now.</p>
            {results.players.length === 0 && <p className='muted'>No players are available right now.</p>}
            <div className={styles.results}>
              {results.players.map((player) => (
                <PlayerResult
                  key={player.userId}
                  player={player}
                  isFriend={results.friends?.friends.includes(player.userId)}
                  hasRequest={results.friends?.requests.some(({senderId, recipientId}) =>
                    senderId === player.userId || recipientId === player.userId
                  )}
                  partyId={results.partyId}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default SearchPage
