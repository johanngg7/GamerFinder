'use client'

import {useEffect, useState} from 'react'
import {redirect} from 'next/navigation'
import Button from '@/components/Button'
import Card from '@/components/Card'
import {useAuth} from '@/lib/AuthContext'
import {authFetch} from '@/lib/authFetch'
import UserLink from '@/components/UserLink'

async function request(url, options) {
  const res = await authFetch(url, options)
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.error ?? 'Request failed.')
  }
  return data
}

function decisionOptions(value, method) {
  return {
    method,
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
  const [username, setUsername] = useState('')
  const [players, setPlayers] = useState(null)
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

  async function findFriends(event) {
    event.preventDefault()
    setError('')
    setPlayers(null)
    setBusy(true)

    try {
      const data = await request('/api/friends?' + new URLSearchParams({username: username.trim()}))
      setPlayers(data.players)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function decide(url, data, method = 'PATCH') {
    setError('')
    setBusy(true)
    try {
      await request(url, decisionOptions(data, method))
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
      <Card title='Find friends'>
        <form onSubmit={findFriends}>
          <label htmlFor='friendUsername'>Username</label>{' '}
          <input id='friendUsername' value={username} minLength={2} maxLength={20}
            onChange={(event) => setUsername(event.target.value)} required />{' '}
          <Button disabled={busy} type='submit'>Search</Button>
        </form>
        {players?.length === 0 && <p>No players found.</p>}
        {players?.map((player) => {
          const pending = incoming.some(({ senderId }) => senderId === player.uid) ||
            outgoing.some(({ recipientId }) => recipientId === player.uid)

          return (
            <p key={player.uid}>
              <UserLink userId={player.uid} username={player.username}/>{' '}
              {people?.friends.includes(player.uid) ? 'Friends' : pending ? 'Pending' : (
                <Button disabled={busy || !people}
                  onClick={() => decide('/api/friends', {userId: player.uid}, 'POST')}>
                  Add friend
                </Button>
              )}
            </p>
          )
        })}
      </Card>
      {friends.error && <p className='field-error' role='alert'>{friends.error}</p>}
      {!people && !friends.error && <p>Loading...</p>}
      {people && <>
        <Card title='Friends list'>
          <ul>{people.friends.map((uid) => (
            <li key={uid}>
              <UserLink userId={uid} username={name(uid)}/>{people.available?.[uid] > now && ' (Available)'}{' '}
              <Button disabled={busy} variant='secondary'
                onClick={() => decide('/api/friends', {userId: uid, action: 'remove'})}>
                Remove friend
              </Button>
            </li>
          ))}</ul>
        </Card>
        <Card title='Friend requests'>
          <ul>
            {outgoing.map(({ recipientId }) => (
              <li key={recipientId}>
                <UserLink userId={recipientId} username={name(recipientId)}/>{' '}
                <Button disabled={busy} variant='secondary'
                  onClick={() => decide('/api/friends', { userId: recipientId, action: 'cancel' })}>
                  Cancel request
                </Button>
              </li>
            ))}
            {incoming.map(({ senderId }) => (
              <li key={senderId}>
                <UserLink userId={senderId} username={name(senderId)}/>{' '}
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
