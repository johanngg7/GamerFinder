import {useState} from 'react'
import {authFetch} from '@/lib/authFetch'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Card from '@/components/Card'
import {platformName} from './options'
import UserLink from '@/components/UserLink'

function PlayerResult({player, isFriend, hasRequest, partyId}) {
  const [busy, setBusy] = useState(false)
  const [inviteSent, setInviteSent] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const [error, setError] = useState('')
  const canInvite = partyId && !inviteSent
  const canAddFriend = !isFriend && !hasRequest && !requestSent

  async function send(url, setSent) {
    setBusy(true)
    setError('')

    try {
      const res = await authFetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({userId: player.userId})
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? 'Could not send request.')
      }
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title={<UserLink userId={player.userId} username={player.username}/> ?? 'Unknown player'}>
      <Badge>{platformName(player.platform)}</Badge>
      {canInvite && (
        <Button disabled={busy} onClick={() => send(`/api/parties/${partyId}/invites`, setInviteSent)}>
          Invite to party
        </Button>
      )}
      {canAddFriend && (
        <Button disabled={busy} onClick={() => send('/api/friends', setRequestSent)}>
          Add friend
        </Button>
      )}
      {hasRequest && <p>Request pending</p>}
      {inviteSent && <p role='status'>Invite sent</p>}
      {requestSent && <p role='status'>Request sent</p>}
      {error && <p className='field-error' role='alert'>{error}</p>}
    </Card>
  )
}

export default PlayerResult
