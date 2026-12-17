import Badge from '@/components/Badge'
import Card from '@/components/Card'
import {platformName} from './options'
import styles from './search.module.css'
import UserLink from '@/components/UserLink'

const modeName = (id) => id.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

function PartyResult(props) {
  let {party} = props
  let {region, language, experience, microphone, playStyle} = party.preferences
  let mic = microphone === undefined ? null : microphone ? 'Uses a mic' : 'No mic'
  let tags = [region, language, experience, mic, playStyle && modeName(playStyle)].filter(Boolean)

  return (
    <Card title={modeName(party.modeId)}>
      <p className={styles.line}>Hosted by <UserLink userId={party.hostId} username={party.hostUsername}/></p>
      <p className={styles.line}>
        <Badge color='success'>{party.openSpots} of {party.size} spots open</Badge>
      </p>
      {party.description && <p className={styles.line}>{party.description}</p>}
      <p className={`muted ${styles.line}`}>Can join on: {party.joinablePlatforms.map(platformName).join(', ')}</p>
      {tags.length > 0 && (
        <div className={styles.tags}>
          {tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}
        </div>
      )}
    </Card>
  )
}

export default PartyResult
