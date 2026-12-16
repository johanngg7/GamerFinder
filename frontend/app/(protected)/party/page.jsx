'use client'

import {useEffect, useState} from 'react'
import Link from 'next/link'
import {redirect} from 'next/navigation'
import Card from '@/components/Card'
import Button from '@/components/Button'
import PartyChat from '@/components/PartyChat'
import {useAuth} from '@/lib/AuthContext'
import CreateParty from './CreateParty'
import Members from './Members'
import PartyInfo from './PartyInfo'
import {partyJson} from './partyJson'

export default function MyPartyPage() {
  const {currentUser} = useAuth()
  const [data, setData] = useState(null)
  const [loadErr, setLoadErr] = useState('')
  const [creating, setCreating] = useState(false)
  const [tick, setTick] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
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
        if (active) {
          setData({uid, ...mine})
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
  const partyUrl = '/api/parties/' + party?.id

  return <>
    <h1>My Party</h1>
    {loadErr && <p className="field-error" role="alert">{loadErr}</p>}
    {!mine && !loadErr && <p role="status">Loading your party…</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
    {party && <>
      <PartyInfo party={party} />
      <Members members={mine.members} hostId={party.hostId} uid={uid} busy={busy}
        onRemove={id => act(partyUrl + '/members/' + encodeURIComponent(id), {method: 'DELETE'})} />
      <PartyChat key={party.id} partyId={party.id} />
    </>}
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
