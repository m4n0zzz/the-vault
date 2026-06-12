'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import type { Invite, Group } from '@/lib/types'

export default function InvitePage() {
  const params = useParams()
  const router = useRouter()
  const code = params.code as string
  const supabase = useMemo(() => createClient(), [])

  const [invite, setInvite] = useState<(Invite & { groups: Group }) | null>(null)
  const [status, setStatus] = useState<
    'loading' | 'ready' | 'joining' | 'success' | 'error' | 'auth'
  >('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setStatus('auth')
        return
      }

      const { data, error: ie } = await supabase
        .from('invites')
        .select('*, groups:group_id(*)')
        .eq('code', code)
        .single()

      if (ie || !data) {
        setStatus('error')
        setError('This invite link is invalid.')
        return
      }
      if (data.used) {
        setStatus('error')
        setError('This invite has already been used.')
        return
      }
      if (new Date(data.expires_at) < new Date()) {
        setStatus('error')
        setError('This invite has expired.')
        return
      }

      const { data: existing } = await supabase
        .from('group_members')
        .select('id')
        .eq('group_id', data.group_id)
        .eq('user_id', user.id)
        .single()

      if (existing) {
        setStatus('error')
        setError('You are already a member of this vault.')
        setTimeout(() => router.push(`/app/groups/${data.group_id}`), 2000)
        return
      }

      setInvite(data)
      setStatus('ready')
    }
    load()
  }, [code, supabase, router])

  const handleJoin = async () => {
    if (!invite) return
    setStatus('joining')
    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setStatus('error')
      setError('Not authenticated')
      return
    }

    const { error: je } = await supabase
      .from('group_members')
      .insert({ group_id: invite.group_id, user_id: user.id, role: 'member' })

    if (je) {
      setStatus('error')
      setError(je.message)
      return
    }

    await supabase
      .from('invites')
      .update({ used: true, used_by: user.id })
      .eq('id', invite.id)

    setStatus('success')
    setTimeout(() => router.push(`/app/groups/${invite.group_id}`), 2000)
  }

  if (status === 'auth') {
    return (
      <main className="min-h-screen bg-night flex items-center justify-center px-6">
        <div className="card max-w-md w-full text-center fade-in">
          <h1 className="font-display text-3xl text-cream font-light mb-4">
            You&apos;ve Been Invited
          </h1>
          <p className="text-stone font-body mb-6">
            Sign in or create an account to join this vault.
          </p>
          <Link
            href={`/login?redirect=/invite/${code}`}
            className="btn-primary inline-block"
          >
            Sign In
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-night flex items-center justify-center px-6">
      <div className="card max-w-md w-full text-center fade-in">
        {status === 'loading' && (
          <p className="text-ash font-body">Loading invite...</p>
        )}

        {status === 'ready' && invite && (
          <>
            <div className="w-16 h-16 rounded-full bg-gold/10 flex items-center justify-center mx-auto mb-6">
              <span className="text-gold font-display text-3xl">
                {invite.groups?.name?.[0]?.toUpperCase() || '?'}
              </span>
            </div>
            <h1 className="font-display text-3xl text-cream font-light mb-2">
              Join the Vault
            </h1>
            <p className="text-stone font-body text-xl mb-2">
              {invite.groups?.name}
            </p>
            {invite.groups?.description && (
              <p className="text-ash font-body text-sm mb-6">
                {invite.groups.description}
              </p>
            )}
            <button onClick={handleJoin} className="btn-primary w-full">
              Join
            </button>
          </>
        )}

        {status === 'joining' && (
          <p className="text-gold font-body">Joining...</p>
        )}

        {status === 'success' && (
          <>
            <p className="text-gold font-display text-2xl mb-2">
              Welcome to the Vault
            </p>
            <p className="text-stone font-body">Redirecting you now...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <p className="text-red-400 font-body mb-4">{error}</p>
            <Link
              href="/app"
              className="text-gold hover:text-gold-hover font-body text-sm"
            >
              Go to your vault
            </Link>
          </>
        )}
      </div>
    </main>
  )
}
