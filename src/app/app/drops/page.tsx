'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DropCard } from '@/components/DropCard'
import type { Drop } from '@/lib/types'

export default function DropsPage() {
  const supabase = useMemo(() => createClient(), [])
  const [drops, setDrops] = useState<Drop[]>([])
  const [filter, setFilter] = useState<'all' | 'private' | 'group'>('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      let q = supabase
        .from('drops')
        .select('*, profiles:user_id(*), groups:group_id(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (filter === 'private') q = q.eq('visibility', 'private')
      if (filter === 'group') q = q.eq('visibility', 'group')

      const { data } = await q
      setDrops(data || [])
      setLoading(false)
    }
    load()
  }, [supabase, filter])

  const filtered = search
    ? drops.filter(
        (d) =>
          d.content?.toLowerCase().includes(search.toLowerCase()) ||
          d.groups?.name?.toLowerCase().includes(search.toLowerCase())
      )
    : drops

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="font-display text-4xl text-cream font-light">My Drops</h1>
        <p className="text-stone font-body mt-2">Every thought you saved. Every moment you held.</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex gap-1 bg-surface rounded-lg p-1 border border-line">
          {(['all', 'private', 'group'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-md text-sm font-body transition-all duration-200 ${
                filter === f ? 'bg-elevated text-cream' : 'text-ash hover:text-stone'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search drops..."
          className="input-field max-w-xs text-sm"
        />
      </div>

      {loading ? (
        <p className="text-ash font-body text-center py-12">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-stone font-body">
            {search ? 'No drops match your search.' : 'No drops yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4 stagger">
          {filtered.map((d) => (
            <DropCard key={d.id} drop={d} />
          ))}
        </div>
      )}
    </div>
  )
}
