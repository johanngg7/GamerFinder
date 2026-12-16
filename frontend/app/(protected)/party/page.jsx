'use client'

import {useEffect, useState} from 'react'
import Link from 'next/link'
import {redirect} from 'next/navigation'
import Card from '@/components/Card'
import Button from '@/components/Button'
import PartyChat from '@/components/PartyChat'
import {useAuth} from '@/lib/AuthContext'
import CreateParty from './CreateParty'
import {partyJson} from './partyJson'

export default function MyPartyPage() {
  const {currentUser} = useAuth()
  const [party, setParty] = useState(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!currentUser) {
      return
    }
    const controller = new AbortController()

    async function loadParty() {
      try {
        const data = await partyJson('/api/parties/me', {signal: controller.signal})
        if (!controller.signal.aborted) {
          setParty({userId: currentUser.uid, id: data.party?.id})
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setParty({userId: currentUser.uid, error: err.message || 'Could not load your party.'})
        }
      }
    }

    loadParty()
    return () => controller.abort()
  }, [currentUser])

  if (!currentUser) {
    redirect('/auth/login')
  }
  if (party?.userId !== currentUser.uid) {
    return <p role="status">Loading your party…</p>
  }
  if (party.error) {
    return <p className="field-error" role="alert">{party.error}</p>
  }
  return <>
    <h1>My Party</h1>
    {party.id && <PartyChat key={party.id} partyId={party.id} />}
    {!party.id && creating && <CreateParty onCancel={() => setCreating(false)} onCreated={id => {
      setCreating(false)
      setParty({userId: currentUser.uid, id})
    }} />}
    {!party.id && !creating && (
      <Card title="You’re not in a party yet">
        <Button onClick={() => setCreating(true)}>Create a party</Button>{' '}
        <Link href="/search" className="btn btn-secondary">Find a party</Link>
      </Card>
    )}
  </>
}
