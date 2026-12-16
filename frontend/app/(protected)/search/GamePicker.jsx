import {useEffect, useState} from 'react'
import Button from '@/components/Button'
import FormField from '@/components/FormField'
import {fetchJson} from './fetchJson'
import styles from './search.module.css'

function GamePicker(props) {
  const [q, setQ] = useState('')
  const [found, setFound] = useState({term: '', games: []})
  const [error, setError] = useState('')

  useEffect(() => {
    let term = q.trim()
    if (!term) return
    let ignore = false

    let timer = setTimeout(() => {
      fetchJson(`/api/search/games?${new URLSearchParams({q: term})}`, 'Could not search for games.')
        .then((data) => {
          if (ignore) return
          setError('')
          setFound({term, games: data.games})
        })
        .catch((err) => {
          console.error('Game search failed.', err)
          if (!ignore) setError('Could not search for games. Please try again.')
        })
    }, 250)

    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [q])

  const choose = (game) => {
    setQ('')
    setFound({term: '', games: []})
    props.onSelect(game)
  }

  const handleKeyDown = (event) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (matches.length > 0) choose(matches[0])
  }

  if (props.game) {
    return (
      <div className={styles.chosen}>
        <span className='field-label'>Game</span>
        <strong>{props.game.name}</strong>
        <Button type='button' variant='secondary' onClick={() => props.onSelect(null)}>Change</Button>
      </div>
    )
  }

  let term = q.trim()
  let matches = term && found.term === term ? found.games : []
  let searched = term && found.term === term

  return (
    <div className={styles.picker}>
      <FormField
        id='game'
        label='Game'
        placeholder='Search by name or nickname, like DBD'
        maxLength={64}
        autoComplete='off'
        value={q}
        onChange={(event) => setQ(event.target.value)}
        onKeyDown={handleKeyDown}
        error={term ? error : ''}
      />
      {searched && !error && matches.length === 0 && <p className='muted'>No games match. Try another name or nickname.</p>}
      {matches.length > 0 && (
        <ul className={styles.matches}>
          {matches.map((game) => (
            <li key={game._id}>
              <button type='button' className={styles.match} onClick={() => choose(game)}>
                {game.name}
                {game.nicknames.length > 0 && <span className='muted'> ({game.nicknames.join(', ')})</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default GamePicker
