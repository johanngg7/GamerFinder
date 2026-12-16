'use client'

import {useEffect, useState} from 'react'
import Link from 'next/link'
import {redirect} from 'next/navigation'
import Card from '@/components/Card'
import PartyChat from '@/components/PartyChat'
import {useAuth} from '@/lib/AuthContext'
import {authFetch} from '@/lib/authFetch'

export default function MyPartyPage() {
  const {currentUser} = useAuth()
  const [party, setParty] = useState(null)

  useEffect(() => {
    if (!currentUser) {
      return
    }
    const controller = new AbortController()

    async function loadParty() {
      try {
        const response = await authFetch('/api/parties/me', {signal: controller.signal})
        const data = await response.json().catch(() => null)
        if (!response.ok || !data) {
          throw new Error(data?.error || 'Could not load your party.')
        }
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
    {party.id ? <PartyChat key={party.id} partyId={party.id} /> : (
      <Card title="You’re not in a party yet">
        <Link href="/search" className="btn btn-primary">Find a party</Link>
      </Card>
    )}
  </>
}
