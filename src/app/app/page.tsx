'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DropComposer } from '@/components/DropComposer'
import { DropCard } from '@/components/DropCard'
import type { Drop, Profile } from '@/lib/types'

export default function DashboardPage() {
  const supabase = useMemo(() => createClient(), [])
  const [drops, setDrops] = useState<Drop[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [prof, drp] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase
          .from('drops')
          .select('*, profiles:user_id(*), groups:group_id(*)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20),
      ])

      setProfile(prof.data)
      setDrops(drp.data || [])
      setLoading(false)
    }
    load()
  }, [supabase])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-ash font-body">Loading...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 fade-in">
      <div>
        <h1 className="font-display text-4xl text-cream font-light">
          Welcome back, {profile?.display_name?.split(' ')[0]}
        </h1>
        <p className="text-stone font-body mt-2">Drop something before it disappears.</p>
      </div>

      <DropComposer
        userId={profile?.id || ''}
        onDropCreated={(d) => setDrops((p) => [d, ...p])}
      />

      <div>
        <h2 className="font-display text-2xl text-cream font-light mb-4">Recent Drops</h2>
        {drops.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-stone font-body text-lg">No drops yet.</p>
            <p className="text-ash font-body text-sm mt-2">
              The Vault is listening. Start with something small.
            </p>
          </div>
        ) : (
          <div className="space-y-4 stagger">
            {drops.map((d) => (
              <DropCard key={d.id} drop={d} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
