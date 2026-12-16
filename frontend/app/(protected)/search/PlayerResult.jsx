import {useState} from 'react'
import {authFetch} from '@/lib/authFetch'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Card from '@/components/Card'
import {platformName} from './options'

function PlayerResult({player, isFriend, hasRequest, partyId}) {
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState('')
  const [error, setError] = useState('')
  const canInvite = isFriend && partyId
  const canAddFriend = !isFriend && !hasRequest

  async function send() {
    setBusy(true)
    setError('')
    const url = canInvite ? `/api/parties/${partyId}/invites` : '/api/friends'

    try {
      const res = await authFetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({userId: player.userId})
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not send request.')
      setSent(canInvite ? 'Invite sent' : 'Request sent')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title={player.username ?? 'Unknown player'}>
      <Badge>{platformName(player.platform)}</Badge>
      {(canInvite || canAddFriend) && !sent && (
        <Button disabled={busy} onClick={send}>{canInvite ? 'Invite to party' : 'Add friend'}</Button>
      )}
      {hasRequest && !sent && <p>Request pending</p>}
      {sent && <p role='status'>{sent}</p>}
      {error && <p className='field-error' role='alert'>{error}</p>}
    </Card>
  )
}

export default PlayerResult
