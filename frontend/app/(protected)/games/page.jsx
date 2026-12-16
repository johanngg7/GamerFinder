'use client'

import {useEffect, useState} from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {redirect} from 'next/navigation'
import Badge from '@/components/Badge'
import Card from '@/components/Card'
import FormField from '@/components/FormField'
import {useAuth} from '@/lib/AuthContext'
import {authFetch} from '@/lib/authFetch'
import {PLATFORM_NAMES, platformName} from '../search/options'

const blankFilters = {q: '', genre: '', platform: ''}

const fetchJson = async (url, fallback) => {

  let res = await authFetch(url)
  let data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error ?? fallback)

  return data
}

function GamesPage() {
  const {currentUser} = useAuth()
  const [filters, setFilters] = useState(blankFilters)
  const [games, setGames] = useState(null)
  const [genres, setGenres] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!currentUser) return
    let ignore = false

    let timer = setTimeout(() => {
      let filled = Object.entries(filters).filter(([, value]) => value.trim() !== '')

      fetchJson(`/api/games?${new URLSearchParams(filled)}`, 'Could not load games.')
        .then((data) => {
          if (ignore) return
          setError('')
          setGames(data.games)
          setGenres(data.genres)
        })
        .catch((err) => {
          console.error('Loading games failed.', err)
          if (!ignore) setError('Could not load games. Please try again.')
        })
    }, 300)

    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [currentUser, filters])

  const handleChange = (event) => setFilters({...filters, [event.target.name]: event.target.value})

  if (!currentUser) redirect('/auth/login')

  return (
    <div>
      <h1>Games</h1>

      <div className='card'>
        <FormField id='q' name='q' label='Search' placeholder='Name or nickname, like DBD' maxLength={64} value={filters.q} onChange={handleChange} />
        <FormField as='select' id='genre' name='genre' label='Genre' value={filters.genre} onChange={handleChange}>
          <option value=''>Any genre</option>
          {genres.map((g) => <option key={g} value={g}>{g}</option>)}
        </FormField>
        <FormField as='select' id='platform' name='platform' label='Platform' value={filters.platform} onChange={handleChange}>
          <option value=''>Any platform</option>
          {Object.entries(PLATFORM_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </FormField>
      </div>

      {error && <p className='field-error' role='alert'>{error}</p>}
      {!games && !error && <p className='muted' role='status'>Loading games...</p>}
      {games?.length === 0 && <p className='muted'>No games match. Try removing a filter.</p>}

      {games?.length > 0 && (
        <div className='card-grid'>
          {games.map((game) => (
            <Link key={game._id} href={`/games/${game._id}`}>
              <Card title={game.name}>
                {game.cover && <Image src={game.cover} alt={`${game.name} cover`} width={264} height={352} unoptimized />}
                {game.nicknames?.length > 0 && <p className='muted'>{game.nicknames.join(', ')}</p>}
                {(game.platforms ?? []).map((p) => <Badge key={p} color='success'>{platformName(p)}</Badge>)}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default GamesPage
