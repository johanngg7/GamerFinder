'use client'

import {useEffect, useState} from 'react'
import {redirect} from 'next/navigation'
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
        if (!response.ok) {
          return
        }
        const data = await response.json()
        if (!controller.signal.aborted) {
          setParty({userId: currentUser.uid, id: data.party?.id})
        }
      } catch {
        if (!controller.signal.aborted) {
          setParty(null)
        }
      }
    }

    loadParty()
    return () => controller.abort()
  }, [currentUser])

  if (!currentUser) {
    redirect('/auth/login')
  }
  if (!party?.id || party.userId !== currentUser.uid) {
    return null
  }
  return <PartyChat key={party.id} partyId={party.id} />
}
