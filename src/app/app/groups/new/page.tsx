'use client'

import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function NewGroupPage() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setLoading(false); return }

    const { data: group, error: ge } = await supabase
      .from('groups')
      .insert({ name: name.trim(), description: description.trim() || null, created_by: user.id })
      .select()
      .single()

    if (ge || !group) { setError(ge?.message || 'Failed'); setLoading(false); return }

    const { error: me } = await supabase
      .from('group_members')
      .insert({ group_id: group.id, user_id: user.id, role: 'owner' })

    if (me) { setError(me.message); setLoading(false); return }

    router.push(`/app/groups/${group.id}`)
  }

  return (
    <div className="max-w-lg fade-in">
      <h1 className="font-display text-4xl text-cream font-light mb-2">Create a Vault</h1>
      <p className="text-stone font-body mb-8">
        A shared space where your group&apos;s history lives.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-stone text-sm mb-1.5 font-body">Vault Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="The name your group uses"
            className="input-field font-display text-xl"
            required
          />
        </div>

        <div>
          <label className="block text-stone text-sm mb-1.5 font-body">
            Description <span className="text-ash">(optional)</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this vault for?"
            className="input-field min-h-[80px] resize-none"
            rows={3}
          />
        </div>

        {error && <p className="text-red-400 text-sm font-body">{error}</p>}

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="btn-primary w-full disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create Vault'}
        </button>
      </form>
    </div>
  )
}
