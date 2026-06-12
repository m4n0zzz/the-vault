'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'
import { DropComposer } from '@/components/DropComposer'
import { DropCard } from '@/components/DropCard'
import { LexiconCard } from '@/components/LexiconCard'
import { InviteModal } from '@/components/InviteModal'
import Link from 'next/link'
import type { Group, GroupMember, Drop, LexiconEntry, Profile } from '@/lib/types'

export default function GroupPage() {
  const params = useParams()
  const groupId = params.id as string
  const supabase = useMemo(() => createClient(), [])

  const [group, setGroup] = useState<Group | null>(null)
  const [members, setMembers] = useState<(GroupMember & { profiles: Profile })[]>([])
  const [drops, setDrops] = useState<Drop[]>([])
  const [lexicon, setLexicon] = useState<LexiconEntry[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [tab, setTab] = useState<'drops' | 'lexicon' | 'members'>('drops')
  const [showInvite, setShowInvite] = useState(false)
  const [isOwner, setIsOwner] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [gRes, mRes, dRes, lRes, pRes] = await Promise.all([
        supabase.from('groups').select('*').eq('id', groupId).single(),
        supabase.from('group_members').select('*, profiles:user_id(*)').eq('group_id', groupId),
        supabase
          .from('drops')
          .select('*, profiles:user_id(*), groups:group_id(*)')
          .eq('group_id', groupId)
          .eq('visibility', 'group')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('lexicon_entries')
          .select('*, profiles:created_by(*)')
          .eq('group_id', groupId)
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').eq('id', user.id).single(),
      ])

      setGroup(gRes.data)
      setMembers(mRes.data || [])
      setDrops(dRes.data || [])
      setLexicon(lRes.data || [])
      setProfile(pRes.data)
      setIsOwner(mRes.data?.find((m: any) => m.user_id === user.id)?.role === 'owner')
      setLoading(false)
    }
    load()
  }, [groupId, supabase])

  if (loading) {
    return <div className="flex items-center justify-center h-64"><p className="text-ash font-body">Loading...</p></div>
  }

  if (!group) {
    return (
      <div className="text-center py-12">
        <p className="text-stone font-body text-lg">Vault not found.</p>
        <Link href="/app/groups" className="text-gold hover:text-gold-hover font-body text-sm mt-2 inline-block">
          Back to vaults
        </Link>
      </div>
    )
  }

  const tabs = [
    { key: 'drops' as const, label: 'Drops', count: drops.length },
    { key: 'lexicon' as const, label: 'Lexicon', count: lexicon.length },
    { key: 'members' as const, label: 'Members', count: members.length },
  ]

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-4xl text-cream font-light">{group.name}</h1>
          {group.description && <p className="text-stone font-body mt-2">{group.description}</p>}
          <div className="flex items-center gap-2 mt-3">
            {members.slice(0, 5).map((m) => (
              <div
                key={m.id}
                className="w-7 h-7 rounded-full bg-gold/20 flex items-center justify-center text-gold text-xs font-display -ml-1 first:ml-0 border border-night"
                title={m.profiles?.display_name || ''}
              >
                {m.profiles?.display_name?.[0]?.toUpperCase() || '?'}
              </div>
            ))}
            {members.length > 5 && (
              <span className="text-ash text-xs font-body ml-1">+{members.length - 5}</span>
            )}
          </div>
        </div>
        {isOwner && (
          <button onClick={() => setShowInvite(true)} className="btn-secondary text-sm">
            Invite
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-5 py-3 text-sm font-body transition-all duration-200 border-b-2 -mb-px ${
              tab === t.key ? 'text-gold border-gold' : 'text-stone hover:text-cream border-transparent'
            }`}
          >
            {t.label}
            <span className="ml-2 text-xs text-ash">({t.count})</span>
          </button>
        ))}
      </div>

      {tab === 'drops' && (
        <div className="space-y-4">
          <DropComposer
            userId={profile?.id || ''}
            defaultGroupId={groupId}
            onDropCreated={(d) => setDrops((p) => [d, ...p])}
          />
          {drops.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-stone font-body">No shared drops yet.</p>
              <p className="text-ash font-body text-sm mt-1">Drop something above to start your vault&apos;s memory.</p>
            </div>
          ) : (
            <div className="space-y-4 stagger">
              {drops.map((d) => <DropCard key={d.id} drop={d} />)}
            </div>
          )}
        </div>
      )}

      {tab === 'lexicon' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link href={`/app/groups/${groupId}/lexicon/new`} className="btn-primary text-sm">
              + Add Entry
            </Link>
          </div>
          {lexicon.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-stone font-body">The lexicon is empty.</p>
              <p className="text-ash font-body text-sm mt-1">Every group has a private language. Start documenting yours.</p>
            </div>
          ) : (
            <div className="grid gap-4 stagger">
              {lexicon.map((e) => <LexiconCard key={e.id} entry={e} groupId={groupId} />)}
            </div>
          )}
        </div>
      )}

      {tab === 'members' && (
        <div className="grid gap-3">
          {members.map((m) => (
            <div key={m.id} className="card flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center text-gold font-display text-lg">
                {m.profiles?.display_name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-cream font-body text-sm">{m.profiles?.display_name || 'Unknown'}</p>
                <p className="text-ash text-xs font-body">{m.profiles?.email}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-body ${
                m.role === 'owner' ? 'bg-gold/10 text-gold' : 'bg-elevated text-ash'
              }`}>{m.role}</span>
            </div>
          ))}
        </div>
      )}

      {showInvite && <InviteModal groupId={groupId} onClose={() => setShowInvite(false)} />}
    </div>
  )
}
