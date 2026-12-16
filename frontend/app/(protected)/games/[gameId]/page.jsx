'use client'

import {useEffect, useState} from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {redirect, useParams} from 'next/navigation'
import Badge from '@/components/Badge'
import Card from '@/components/Card'
import {useAuth} from '@/lib/AuthContext'
import {authFetch} from '@/lib/authFetch'
import {platformName} from '../../search/options'

const fetchJson = async (url, fallback) => {

  let res = await authFetch(url)
  let data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error ?? fallback)

  return data
}

const crossPlayText = (mode) => {

  let groups = mode.crossPlayGroups ?? []
  if (groups.length === 0) return 'No cross-play'

  return groups.map((group) => `Cross-play: ${group.map(platformName).join(', ')}`).join('. ')
}

function GameDetailPage() {
  const {currentUser} = useAuth()
  const {gameId} = useParams()
  const [game, setGame] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!currentUser) return
    let ignore = false

    fetchJson(`/api/games/${encodeURIComponent(gameId)}`, 'Could not load this game.')
      .then((data) => {
        if (ignore) return
        setError('')
        setGame(data.game)
      })
      .catch((err) => {
        console.error('Loading game failed.', err)
        if (!ignore) setError(err.message)
      })

    return () => {
      ignore = true
    }
  }, [currentUser, gameId])

  if (!currentUser) redirect('/auth/login')

  return (
    <div>
      <Link href='/games' className='btn btn-secondary'>Back to games</Link>

      {error && <p className='field-error' role='alert'>{error}</p>}
      {!game && !error && <p className='muted' role='status'>Loading game...</p>}

      {game && (
        <>
          <h1>{game.name}</h1>

          <div className='card'>
            {game.cover && <Image src={game.cover} alt={`${game.name} cover`} width={264} height={352} unoptimized />}
            {game.nicknames?.length > 0 && <p className='muted'>Also called {game.nicknames.join(', ')}</p>}
            {game.summary && <p>{game.summary}</p>}
            <p>
              {(game.genres ?? []).map((g) => <Badge key={g}>{g}</Badge>)}
              {(game.themes ?? []).map((t) => <Badge key={t} color='highlight'>{t}</Badge>)}
            </p>
            <p>
              {(game.gameModes ?? []).map((m) => <Badge key={m} color='highlight'>{m}</Badge>)}
            </p>
            <p>
              {(game.platforms ?? []).map((p) => <Badge key={p} color='success'>{platformName(p)}</Badge>)}
            </p>
          </div>

          <h2>Modes</h2>
          {!game.modes?.length && <p className='muted'>No modes listed yet.</p>}
          <div className='card-grid'>
            {(game.modes ?? []).map((mode) => (
              <Card key={mode.id} title={mode.name ?? mode.id}>
                {mode.maxSize && <p>Party size: up to {mode.maxSize} players</p>}
                <p>
                  {(mode.platforms ?? []).map((p) => <Badge key={p} color='success'>{platformName(p)}</Badge>)}
                </p>
                <p className='muted'>{crossPlayText(mode)}</p>
                {mode.note && <p className='muted'>{mode.note}</p>}
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default GameDetailPage
