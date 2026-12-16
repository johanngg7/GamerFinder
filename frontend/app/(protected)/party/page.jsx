'use client'

import {useEffect, useState} from 'react'
import Link from 'next/link'
import {redirect} from 'next/navigation'
import Card from '@/components/Card'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import PartyChat from '@/components/PartyChat'
import {useAuth} from '@/lib/AuthContext'
import CreateParty from './CreateParty'
import JoinRequests from './JoinRequests'
import Members from './Members'
import PartyInfo from './PartyInfo'
import {partyJson} from './partyJson'
import styles from './party.module.css'

export default function MyPartyPage() {
  const {currentUser} = useAuth()
  const [data, setData] = useState(null)
  const [loadErr, setLoadErr] = useState('')
  const [creating, setCreating] = useState(false)
  const [tick, setTick] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)
  const uid = currentUser?.uid

  useEffect(() => {
    if (!uid) {
      return
    }
    let active = true
    let timer

    async function load() {
      try {
        const mine = await partyJson('/api/parties/me')
        let reqs = []
        if (mine.party?.hostId === uid) {
          reqs = (await partyJson('/api/parties/' + mine.party.id + '/requests')).requests
        }
        if (active) {
          setData({uid, ...mine, reqs})
          setLoadErr('')
        }
      } catch (err) {
        if (active) {
          setLoadErr(err.message || 'Could not load your party.')
        }
      } finally {
        if (active) {
          timer = setTimeout(load, 3000)
        }
      }
    }

    load()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [uid, tick])

  async function act(url, options) {
    setBusy(true)
    setError('')
    try {
      await partyJson(url, options)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setTick(n => n + 1)
    }
  }

  if (!currentUser) {
    redirect('/auth/login')
  }

  const mine = data?.uid === uid ? data : null
  const party = mine?.party
  const isHost = party?.hostId === uid
  const partyUrl = '/api/parties/' + party?.id

  function decide(id, action) {
    return act(partyUrl + '/requests/' + id, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({action})
    })
  }

  async function leave() {
    await act(partyUrl + (isHost ? '/close' : '/leave'), {method: 'POST'})
    setConfirm(null)
  }

  return <>
    <h1>My Party</h1>
    {loadErr && <p className="field-error" role="alert">{loadErr}</p>}
    {!mine && !loadErr && <p role="status">Loading your party…</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
    {party && <div className={styles.stack}>
      <PartyInfo party={party} />
      <Members members={mine.members} hostId={party.hostId} uid={uid} busy={busy}
        onRemove={id => act(partyUrl + '/members/' + encodeURIComponent(id), {method: 'DELETE'})} />
      {isHost && party.openSpots === party.size - 1 && (
        <p className="muted">You are the only member. <Link href="/search">Invite available players from search.</Link></p>
      )}
      {isHost && <JoinRequests reqs={mine.reqs} full={party.openSpots < 1} busy={busy} onDecide={decide} />}
      <PartyChat key={party.id} partyId={party.id} />
      <div>
        <Button variant="danger" disabled={busy} onClick={() => setConfirm(party.id)}>
          {isHost ? 'Close party' : 'Leave party'}
        </Button>
      </div>
      <Modal isOpen={confirm === party.id} handleClose={() => setConfirm(null)} title={isHost ? 'Close this party?' : 'Leave this party?'}>
        <p>{isHost
          ? 'Every member is removed and pending requests are canceled.'
          : 'Your spot opens up for another player.'}</p>
        <div className="modal-actions">
          <Button variant="secondary" disabled={busy} onClick={() => setConfirm(null)}>Cancel</Button>
          <Button variant="danger" disabled={busy} onClick={leave}>{isHost ? 'Close party' : 'Leave party'}</Button>
        </div>
      </Modal>
    </div>}
    {mine && !party && creating && <CreateParty onCancel={() => setCreating(false)} onCreated={() => {
      setCreating(false)
      setData(null)
      setTick(n => n + 1)
    }} />}
    {mine && !party && !creating && (
      <Card title="You’re not in a party yet">
        <Button onClick={() => setCreating(true)}>Create a party</Button>{' '}
        <Link href="/search" className="btn btn-secondary">Find a party</Link>
      </Card>
    )}
  </>
}
