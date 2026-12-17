import {useState} from 'react'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Card from '@/components/Card'
import FormField from '@/components/FormField'
import {fetchJson} from './fetchJson'
import {platformName} from './options'
import styles from './search.module.css'
import UserLink from '@/components/UserLink'

const modeName = (id) => id.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

const jsonInit = (method, body) => ({
  method,
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify(body)
})

function PartyResult(props) {
  let {party} = props
  let {region, language, experience, microphone, playStyle} = party.preferences
  let mic = microphone === undefined ? null : microphone ? 'Uses a mic' : 'No mic'
  let tags = [region, language, experience, mic, playStyle && modeName(playStyle)].filter(Boolean)
  let platforms = party.joinablePlatforms
  let url = `/api/parties/${party.id}/requests`

  const [platform, setPlatform] = useState(platforms.includes(props.platform) ? props.platform : platforms[0] ?? '')
  const [requestId, setRequestId] = useState(party.requestId)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleRequest = async () => {
    setBusy(true)
    setError('')

    try {
      let data = await fetchJson(url, 'Could not send the join request.', jsonInit('POST', {platform}))
      setRequestId(data.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleCancel = async () => {
    setBusy(true)
    setError('')

    try {
      await fetchJson(`${url}/${requestId}`, 'Could not cancel the join request.', jsonInit('PATCH', {action: 'cancel'}))
      setRequestId(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const renderJoin = () => {
    if (requestId) {
      return (
        <div className={styles.chosen}>
          <p className={styles.line} role='status'>Request sent. The host will accept or decline it.</p>
          <Button type='button' variant='secondary' disabled={busy} onClick={handleCancel}>Cancel request</Button>
        </div>
      )
    }
    if (props.inParty) return <p className={`muted ${styles.line}`}>Leave your current party to request to join this one.</p>

    return (
      <div className={styles.chosen}>
        {platforms.length > 1 && (
          <FormField as='select' id={`platform-${party.id}`} label='Join on' value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {platforms.map((p) => <option key={p} value={p}>{platformName(p)}</option>)}
          </FormField>
        )}
        <Button type='button' disabled={busy || !platform} onClick={handleRequest}>
          {busy ? 'Sending...' : 'Request to join'}
        </Button>
      </div>
    )
  }

  return (
    <Card title={modeName(party.modeId)}>
      <p className={styles.line}>Hosted by <UserLink userId={party.hostId} username={party.hostUsername}/></p>
      <p className={styles.line}>
        <Badge color='success'>{party.openSpots} of {party.size} spots open</Badge>
      </p>
      {party.description && <p className={styles.line}>{party.description}</p>}
      <p className={`muted ${styles.line}`}>Can join on: {platforms.map(platformName).join(', ')}</p>
      {tags.length > 0 && (
        <div className={`${styles.tags} ${styles.line}`}>
          {tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}
        </div>
      )}
      {renderJoin()}
      {error && <p className='field-error' role='alert'>{error}</p>}
    </Card>
  )
}

export default PartyResult
