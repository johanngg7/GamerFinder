'use client'

import {useEffect, useState} from 'react'
import {redirect} from 'next/navigation'
import Button from '@/components/Button'
import Card from '@/components/Card'
import {useAuth} from '@/lib/AuthContext'
import {authFetch} from '@/lib/authFetch'

async function request(url, options) {
  const res = await authFetch(url, options)
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.error ?? 'Request failed.')
  }
  return data
}

function decisionOptions(value) {
  return {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  }
}

function loadSection(url, showResult) {
  return request(url).then(
    (data) => showResult({data, error: ''}),
    (err) => showResult({data: null, error: err.message})
  )
}

function loadPage(showFriends, showInvites) {
  return Promise.all([
    loadSection('/api/friends', showFriends),
    loadSection('/api/parties/me/invites', showInvites)
  ])
}

export default function FriendsPage() {
  const { currentUser } = useAuth()
  const [friends, setFriends] = useState({data: null, error: ''})
  const [partyInvites, setPartyInvites] = useState({data: null, error: ''})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!currentUser) {
      return
    }
    let active = true

    loadPage(
      (result) => {
        if (active) {
          setFriends(result)
        }
      },
      (result) => {
        if (active) {
          setPartyInvites(result)
        }
      }
    )

    return () => {
      active = false
    }
  }, [currentUser])

  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(clock)
  }, [])

  async function decide(url, data) {
    setError('')
    setBusy(true)
    try {
      await request(url, decisionOptions(data))
      await loadPage(setFriends, setPartyInvites)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!currentUser) {
    redirect('/auth/login')
  }

  const people = friends.data
  const invites = partyInvites.data?.invites ?? []
  const name = (uid) => people?.names[uid] ?? 'Unknown player'
  const requests = people?.requests ?? []
  const incoming = requests.filter(({ recipientId }) => recipientId === currentUser.uid)
  const outgoing = requests.filter(({ senderId }) => senderId === currentUser.uid)

  return (
    <>
      <h1>Friends</h1>
      {error && <p className='field-error' role='alert'>{error}</p>}
      {friends.error && <p className='field-error' role='alert'>{friends.error}</p>}
      {!people && !friends.error && <p>Loading...</p>}
      {people && <>
        <Card title='Friends list'>
          <ul>{people.friends.map((uid) => (
            <li key={uid}>{name(uid)}{people.available?.[uid] > now && ' (Available)'}</li>
          ))}</ul>
        </Card>
        <Card title='Friend requests'>
          <ul>
            {outgoing.map(({ recipientId }) => (
              <li key={recipientId}>
                {name(recipientId)}{' '}
                <Button disabled={busy} variant='secondary'
                  onClick={() => decide('/api/friends', { userId: recipientId, action: 'cancel' })}>
                  Cancel request
                </Button>
              </li>
            ))}
            {incoming.map(({ senderId }) => (
              <li key={senderId}>
                {name(senderId)}{' '}
                <Button disabled={busy} onClick={() => decide('/api/friends', { userId: senderId, action: 'accept' })}>
                  Accept
                </Button>{' '}
                <Button disabled={busy} variant='secondary' onClick={() => decide('/api/friends', { userId: senderId, action: 'decline' })}>
                  Decline
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </>}
      <Card title='Party invites'>
        {partyInvites.error && <p className='field-error' role='alert'>{partyInvites.error}</p>}
        <ul>
          {invites.map((invite) => {
            const url = `/api/parties/${invite.partyId}/invites/${invite.id}`
            return (
              <li key={invite.id}>
                {invite.gameId}{' '}
                <Button disabled={busy} onClick={() => decide(url, { action: 'accept' })}>Join</Button>{' '}
                <Button disabled={busy} variant='secondary' onClick={() => decide(url, { action: 'decline' })}>Decline</Button>
              </li>
            )
          })}
        </ul>
      </Card>
    </>
  )
}
