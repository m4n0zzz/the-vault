'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface GroupWithMeta {
  id: string
  name: string
  description: string | null
  role: string
  member_count: number
}

export default function GroupsPage() {
  const supabase = useMemo(() => createClient(), [])
  const [groups, setGroups] = useState<GroupWithMeta[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      const { data: memberships } = await supabase
        .from('group_members')
        .select('role, groups:group_id(id, name, description)')
        .eq('user_id', user.id)

      if (memberships) {
        const enriched = await Promise.all(
          memberships.map(async (m: any) => {
            const { count } = await supabase
              .from('group_members')
              .select('*', { count: 'exact', head: true })
              .eq('group_id', m.groups.id)

            return {
              ...m.groups,
              role: m.role,
              member_count: count || 0,
            }
          })
        )

        setGroups(enriched)
      }

      setLoading(false)
    }

    load()
  }, [supabase])

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-4xl text-cream font-light">
            My Vaults
          </h1>
          <p className="text-stone font-body mt-2">
            Shared spaces for shared history.
          </p>
        </div>

        <Link href="/app/groups/new" className="btn-primary text-sm">
          + New Vault
        </Link>
      </div>

      {loading ? (
        <p className="text-ash font-body text-center py-12">Loading...</p>
      ) : groups.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-stone font-body text-lg">No vaults yet.</p>
          <p className="text-ash font-body text-sm mt-2">
            Create a vault to start building your group&apos;s history.
          </p>
          <Link
            href="/app/groups/new"
            className="btn-primary text-sm mt-4 inline-block"
          >
            Create Your First Vault
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 stagger">
          {groups.map((g) => (
            <Link
              key={g.id}
              href={`/app/groups/${g.id}`}
              className="card hover:border-gold/30 group cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-2xl text-cream group-hover:text-gold transition-colors duration-200">
                    {g.name}
                  </h3>

                  {g.description && (
                    <p className="text-stone font-body text-sm mt-1">
                      {g.description}
                    </p>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs text-ash font-body">
                    {g.member_count}{' '}
                    {g.member_count === 1 ? 'member' : 'members'}
                  </span>

                  {g.role === 'owner' && (
                    <span className="block text-xs text-gold font-body mt-0.5">
                      Owner
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}