'use client'

import { useEffect, useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import type { GroupMember, Profile } from '@/lib/types'

export default function NewLexiconEntryPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.id as string
  const supabase = useMemo(() => createClient(), [])

  const [phrase, setPhrase] = useState('')
  const [meaning, setMeaning] = useState('')
  const [originStory, setOriginStory] = useState('')
  const [firstUsedDate, setFirstUsedDate] = useState('')
  const [peopleInvolved, setPeopleInvolved] = useState<string[]>([])
  const [members, setMembers] = useState<(GroupMember & { profiles: Profile })[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('group_members')
      .select('*, profiles:user_id(*)')
      .eq('group_id', groupId)
      .then(({ data }) => setMembers(data || []))
  }, [groupId, supabase])

  const togglePerson = (uid: string) =>
    setPeopleInvolved((p) => (p.includes(uid) ? p.filter((x) => x !== uid) : [...p, uid]))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phrase.trim() || !meaning.trim()) return
    setLoading(true)
    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setLoading(false); return }

    const { error: ie } = await supabase.from('lexicon_entries').insert({
      group_id: groupId,
      created_by: user.id,
      phrase: phrase.trim(),
      meaning: meaning.trim(),
      origin_story: originStory.trim() || null,
      first_used_date: firstUsedDate || null,
      people_involved: peopleInvolved,
    })

    if (ie) { setError(ie.message); setLoading(false); return }
    router.push(`/app/groups/${groupId}`)
  }

  return (
    <div className="max-w-xl fade-in">
      <h1 className="font-display text-4xl text-cream font-light mb-2">New Lexicon Entry</h1>
      <p className="text-stone font-body mb-8">Document something only your group understands.</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-gold text-xs font-body uppercase tracking-widest mb-2">The Phrase</label>
          <input type="text" value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder='e.g., "The Shawarma Standard"' className="input-field font-display text-xl" required />
        </div>

        <div>
          <label className="block text-gold text-xs font-body uppercase tracking-widest mb-2">What It Means</label>
          <textarea value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="Explain it like you would to an outsider who would never get it..." className="input-field min-h-[80px] resize-none" rows={3} required />
        </div>

        <div>
          <label className="block text-gold text-xs font-body uppercase tracking-widest mb-2">Origin Story <span className="text-ash normal-case">(optional)</span></label>
          <textarea value={originStory} onChange={(e) => setOriginStory(e.target.value)} placeholder="How did this start? What happened?" className="input-field min-h-[80px] resize-none" rows={3} />
        </div>

        <div>
          <label className="block text-gold text-xs font-body uppercase tracking-widest mb-2">First Used <span className="text-ash normal-case">(optional)</span></label>
          <input type="date" value={firstUsedDate} onChange={(e) => setFirstUsedDate(e.target.value)} className="input-field" />
        </div>

        <div>
          <label className="block text-gold text-xs font-body uppercase tracking-widest mb-2">People Involved <span className="text-ash normal-case">(optional)</span></label>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <button
                key={m.user_id}
                type="button"
                onClick={() => togglePerson(m.user_id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-body transition-all duration-200 border ${
                  peopleInvolved.includes(m.user_id)
                    ? 'bg-gold/10 border-gold/30 text-cream'
                    : 'bg-elevated border-line text-stone hover:border-gold/20'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-gold/20 flex items-center justify-center text-gold text-xs font-display">
                  {m.profiles?.display_name?.[0]?.toUpperCase() || '?'}
                </span>
                {m.profiles?.display_name || 'Unknown'}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-red-400 text-sm font-body">{error}</p>}

        <div className="flex gap-3 pt-3">
          <button type="button" onClick={() => router.back()} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={loading || !phrase.trim() || !meaning.trim()} className="btn-primary flex-1 disabled:opacity-50">
            {loading ? 'Saving...' : 'Add to Lexicon'}
          </button>
        </div>
      </form>
    </div>
  )
}
