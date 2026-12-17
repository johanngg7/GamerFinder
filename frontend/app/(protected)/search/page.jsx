'use client'

import {useState} from 'react'
import {redirect} from 'next/navigation'
import {useAuth} from '@/lib/AuthContext'
import AvailabilityPanel from './AvailabilityPanel'
import {fetchJson} from './fetchJson'
import PartyResult from './PartyResult'
import PlayerResult from './PlayerResult'
import SearchFilters from './SearchFilters'
import styles from './search.module.css'
import {useAvailability} from './useAvailability'

const blankFilters = {
  gameId: '',
  q: '',
  platform: '',
  region: '',
  language: '',
  experience: '',
  microphone: '',
  playStyle: ''
}

function SearchPage() {
  const {currentUser} = useAuth()
  const [game, setGame] = useState(null)
  const [filters, setFilters] = useState(blankFilters)
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const availability = useAvailability(currentUser)

  const handleChange = (name, value) => setFilters({...filters, [name]: value})

  const handleSelectGame = (picked) => {
    let platform = picked?.platforms.includes(filters.platform) ? filters.platform : ''
    setGame(picked)
    setFilters({...filters, gameId: picked?._id ?? '', platform})
    setResults(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResults(null)

    let filled = Object.entries(filters).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value !== '')
    let gameName = game.name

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
      setResults({...data, gameName, friends, partyId, inParty: Boolean(party), platform: filters.platform})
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

      <AvailabilityPanel
        status={availability.status}
        notice={availability.notice}
        busy={availability.busy}
        game={game}
        onMark={availability.markAvailable}
        onStop={availability.stopAvailable}
      />

      <SearchFilters game={game} filters={filters} loading={loading} onChange={handleChange} onSelectGame={handleSelectGame} onSubmit={handleSubmit} />

      {loading && <p className='muted' role='status'>Searching...</p>}
      {error && <p className='field-error' role='alert'>{error}</p>}

      {results && (
        <>
          <section className={styles.section}>
            <h2>Open parties for {results.gameName}</h2>
            {results.parties.length === 0 && <p className='muted'>No open parties match. Try different words or remove a filter.</p>}
            <div className={styles.results}>
              {results.parties.map((party) => (
                <PartyResult key={party.id} party={party} inParty={results.inParty} platform={results.platform} />
              ))}
            </div>
          </section>

          <section className={styles.section}>
            <h2>Available players for {results.gameName}</h2>
            <p className='muted'>Description, microphone, and play style only apply to parties.</p>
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
