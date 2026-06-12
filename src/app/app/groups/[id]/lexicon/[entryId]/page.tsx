'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'
import type { LexiconEntry, LexiconReaction, LexiconComment, Profile, GroupMember } from '@/lib/types'

const EMOJIS = ['👍', '❤️', '😂', '😮', '🔥', '💀']

export default function LexiconEntryPage() {
  const params = useParams()
  const groupId = params.id as string
  const entryId = params.entryId as string
  const supabase = useMemo(() => createClient(), [])

  const [entry, setEntry] = useState<LexiconEntry | null>(null)
  const [reactions, setReactions] = useState<LexiconReaction[]>([])
  const [comments, setComments] = useState<(LexiconComment & { profiles: Profile })[]>([])
  const [members, setMembers] = useState<(GroupMember & { profiles: Profile })[]>([])
  const [newComment, setNewComment] = useState('')
  const [uid, setUid] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUid(user.id)

      const [eRes, rRes, cRes, mRes] = await Promise.all([
        supabase.from('lexicon_entries').select('*, profiles:created_by(*)').eq('id', entryId).single(),
        supabase.from('lexicon_reactions').select('*, profiles:user_id(*)').eq('entry_id', entryId),
        supabase.from('lexicon_comments').select('*, profiles:user_id(*)').eq('entry_id', entryId).order('created_at'),
        supabase.from('group_members').select('*, profiles:user_id(*)').eq('group_id', groupId),
      ])

      setEntry(eRes.data)
      setReactions(rRes.data || [])
      setComments(cRes.data || [])
      setMembers(mRes.data || [])
      setLoading(false)
    }
    load()
  }, [entryId, groupId, supabase])

  const toggleReaction = async (emoji: string) => {
    const existing = reactions.find((r) => r.user_id === uid && r.emoji === emoji)
    if (existing) {
      await supabase.from('lexicon_reactions').delete().eq('id', existing.id)
      setReactions((p) => p.filter((r) => r.id !== existing.id))
    } else {
      const { data } = await supabase
        .from('lexicon_reactions')
        .insert({ entry_id: entryId, user_id: uid, emoji })
        .select('*, profiles:user_id(*)')
        .single()
      if (data) setReactions((p) => [...p, data])
    }
  }

  const addComment = async () => {
    if (!newComment.trim()) return
    const { data } = await supabase
      .from('lexicon_comments')
      .insert({ entry_id: entryId, user_id: uid, content: newComment.trim() })
      .select('*, profiles:user_id(*)')
      .single()
    if (data) { setComments((p) => [...p, data]); setNewComment('') }
  }

  const deleteComment = async (cid: string) => {
    await supabase.from('lexicon_comments').delete().eq('id', cid)
    setComments((p) => p.filter((c) => c.id !== cid))
  }

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-ash font-body">Loading...</p></div>

  if (!entry) return (
    <div className="text-center py-12">
      <p className="text-stone font-body">Entry not found.</p>
      <Link href={`/app/groups/${groupId}`} className="text-gold text-sm font-body mt-2 inline-block">Back to vault</Link>
    </div>
  )

  const rc: Record<string, { count: number; mine: boolean }> = {}
  EMOJIS.forEach((e) => {
    const m = reactions.filter((r) => r.emoji === e)
    rc[e] = { count: m.length, mine: m.some((r) => r.user_id === uid) }
  })

  const people = (entry.people_involved || []).map((id) => {
    const mem = members.find((m) => m.user_id === id)
    return mem?.profiles?.display_name || 'Unknown'
  })

  return (
    <div className="max-w-2xl space-y-6 fade-in">
      <Link href={`/app/groups/${groupId}`} className="text-stone hover:text-gold text-sm font-body transition-colors">
        ← Back to vault
      </Link>

      <div className="card">
        <h1 className="font-display text-4xl text-cream font-light">&ldquo;{entry.phrase}&rdquo;</h1>

        <div className="mt-4">
          <h2 className="text-gold text-xs font-body uppercase tracking-widest mb-2">Meaning</h2>
          <p className="text-cream font-body leading-relaxed">{entry.meaning}</p>
        </div>

        {entry.origin_story && (
          <div className="mt-5 pt-5 border-t border-line">
            <h2 className="text-gold text-xs font-body uppercase tracking-widest mb-2">Origin Story</h2>
            <p className="text-stone font-body leading-relaxed italic">{entry.origin_story}</p>
          </div>
        )}

        <div className="mt-5 pt-5 border-t border-line flex flex-wrap gap-6">
          {entry.first_used_date && (
            <div>
              <h2 className="text-gold text-xs font-body uppercase tracking-widest mb-1">First Used</h2>
              <p className="text-stone font-body text-sm">{formatDate(entry.first_used_date)}</p>
            </div>
          )}
          {people.length > 0 && (
            <div>
              <h2 className="text-gold text-xs font-body uppercase tracking-widest mb-1">People Involved</h2>
              <p className="text-stone font-body text-sm">{people.join(', ')}</p>
            </div>
          )}
          <div>
            <h2 className="text-gold text-xs font-body uppercase tracking-widest mb-1">Added By</h2>
            <p className="text-stone font-body text-sm">{entry.profiles?.display_name || 'Unknown'}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-gold text-xs font-body uppercase tracking-widest mb-3">Reactions</h2>
        <div className="flex gap-2 flex-wrap">
          {EMOJIS.map((e) => (
            <button
              key={e}
              onClick={() => toggleReaction(e)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-body transition-all duration-200 border ${
                rc[e].mine ? 'bg-gold/10 border-gold/30 text-cream' : 'bg-elevated border-line text-stone hover:border-gold/20'
              }`}
            >
              <span className="text-base">{e}</span>
              {rc[e].count > 0 && <span className="text-xs">{rc[e].count}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="text-gold text-xs font-body uppercase tracking-widest mb-3">Comments ({comments.length})</h2>
        <div className="space-y-3 mb-4">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3 group">
              <div className="w-7 h-7 rounded-full bg-gold/20 flex items-center justify-center text-gold text-xs font-display shrink-0">
                {c.profiles?.display_name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-cream text-sm font-body">{c.profiles?.display_name}</span>
                  <span className="text-ash text-xs font-body">{formatDate(c.created_at)}</span>
                </div>
                <p className="text-stone text-sm font-body mt-0.5">{c.content}</p>
              </div>
              {c.user_id === uid && (
                <button onClick={() => deleteComment(c.id)} className="text-ash hover:text-red-400 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                  Delete
                </button>
              )}
            </div>
          ))}
          {comments.length === 0 && <p className="text-ash text-sm font-body">No comments yet.</p>}
        </div>
        <div className="flex gap-2 pt-3 border-t border-line">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addComment()}
            placeholder="Add a comment..."
            className="input-field flex-1 text-sm"
          />
          <button onClick={addComment} disabled={!newComment.trim()} className="btn-primary text-sm disabled:opacity-50">
            Post
          </button>
        </div>
      </div>
    </div>
  )
}
