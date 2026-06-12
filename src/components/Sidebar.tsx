'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Sidebar() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const pathname = usePathname()
  const [displayName, setDisplayName] = useState('')
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([])

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single()

      setDisplayName(profile?.display_name || '')

      const { data: memberships } = await supabase
        .from('group_members')
        .select('groups:group_id(id, name)')
        .eq('user_id', user.id)

      setGroups(memberships?.map((m: any) => m.groups) || [])
    }
    load()
  }, [supabase])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const nav = [
    { href: '/app', label: 'Home', icon: '◆' },
    { href: '/app/drops', label: 'My Drops', icon: '◈' },
    { href: '/app/groups', label: 'Vaults', icon: '◇' },
  ]

  const isActive = (href: string) => {
    if (href === '/app') return pathname === '/app'
    return pathname.startsWith(href)
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-surface border-r border-line flex flex-col z-50">
      <div className="p-6 border-b border-line">
        <Link href="/app">
          <h2 className="font-display text-2xl text-cream font-light">The Vault</h2>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        <div className="px-4 mb-2">
          <span className="text-gold text-xs font-body uppercase tracking-widest px-2">
            Navigate
          </span>
        </div>
        <div className="space-y-0.5 px-3">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-body transition-all duration-200',
                isActive(n.href)
                  ? 'bg-elevated text-gold'
                  : 'text-stone hover:text-cream hover:bg-elevated/50'
              )}
            >
              <span className="text-xs w-5 text-center opacity-60">{n.icon}</span>
              {n.label}
            </Link>
          ))}
        </div>

        {groups.length > 0 && (
          <div className="mt-6 px-4 mb-2">
            <span className="text-gold text-xs font-body uppercase tracking-widest px-2">
              Your Vaults
            </span>
          </div>
        )}
        <div className="space-y-0.5 px-3">
          {groups.map((g) => (
            <Link
              key={g.id}
              href={`/app/groups/${g.id}`}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-body transition-all duration-200',
                pathname === `/app/groups/${g.id}`
                  ? 'bg-elevated text-gold'
                  : 'text-stone hover:text-cream hover:bg-elevated/50'
              )}
            >
              <span className="w-6 h-6 rounded-full bg-gold/15 flex items-center justify-center text-gold text-xs font-display shrink-0">
                {g.name[0]?.toUpperCase()}
              </span>
              <span className="truncate">{g.name}</span>
            </Link>
          ))}
        </div>
      </nav>

      <div className="p-4 border-t border-line">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center text-gold text-sm font-display">
            {displayName[0]?.toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-cream text-sm font-body truncate">{displayName}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="w-full text-left text-ash hover:text-stone text-xs font-body px-2 py-1.5 rounded transition-colors duration-200"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}
