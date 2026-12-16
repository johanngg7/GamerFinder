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

    let filled = Object.entries(filters).filter(([, value]) => value !== '')
    let gameName = game.name

    try {
      let data = await fetchJson(`/api/search?${new URLSearchParams(filled)}`, 'Could not run the search.')
      setResults({...data, gameName})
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
              {results.players.map((player) => <PlayerResult key={player.userId} player={player} />)}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default SearchPage
