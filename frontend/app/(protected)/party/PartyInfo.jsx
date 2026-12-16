import {useEffect, useState} from 'react'
import Badge from '@/components/Badge'
import Card from '@/components/Card'
import {platformName} from '../search/options'
import styles from '../search/search.module.css'
import {partyJson} from './partyJson'

function PartyInfo({party}) {
  const [game, setGame] = useState(null)

  useEffect(() => {
    let active = true
    partyJson('/api/games/' + encodeURIComponent(party.gameId))
      .then(data => {
        if (active) setGame(data.game)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [party.gameId])

  const mode = game?.modes?.find(m => m.id === party.modeId)
  const {region, language, experience, microphone, playStyle} = party.preferences ?? {}
  const mic = microphone === undefined ? null : microphone ? 'Uses a mic' : 'No mic'
  const tags = [region, language, experience, mic, playStyle].filter(Boolean)

  return (
    <Card title={game?.name ?? party.gameId}>
      <p className={styles.line}>{mode?.name ?? party.modeId} on {platformName(party.platform)}</p>
      <p className={styles.line}>
        {party.openSpots > 0
          ? <Badge color='success'>{party.openSpots} of {party.size} spots open</Badge>
          : <Badge color='danger'>Party full</Badge>}
      </p>
      {party.description && <p className={styles.line}>{party.description}</p>}
      {tags.length > 0 && (
        <div className={styles.tags}>
          {tags.map(tag => <Badge key={tag}>{tag}</Badge>)}
        </div>
      )}
    </Card>
  )
}

export default PartyInfo
