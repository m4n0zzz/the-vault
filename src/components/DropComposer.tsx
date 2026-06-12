'use client'

import { useState, useMemo, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { VoiceRecorder } from './VoiceRecorder'
import type { Drop } from '@/lib/types'

interface Props {
  userId: string
  defaultGroupId?: string
  onDropCreated?: (drop: Drop) => void
}

export function DropComposer({ userId, defaultGroupId, onDropCreated }: Props) {
  const supabase = useMemo(() => createClient(), [])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [mode, setMode] = useState<'text' | 'voice'>('text')
  const [content, setContent] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'group'>(
    defaultGroupId ? 'group' : 'private'
  )
  const [loading, setLoading] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  const flash = () => {
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 2000)
  }

  const submitText = async () => {
    if (!content.trim()) return
    setLoading(true)

    const { data, error } = await supabase
      .from('drops')
      .insert({
        user_id: userId,
        group_id: defaultGroupId || null,
        content: content.trim(),
        drop_type: 'text',
        visibility,
      })
      .select('*, profiles:user_id(*), groups:group_id(*)')
      .single()

    if (!error && data) {
      setContent('')
      onDropCreated?.(data)
      flash()
    }
    setLoading(false)
  }

  const submitPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLoading(true)

    const ext = file.name.split('.').pop() || 'jpg'
    const path = `${userId}/${Date.now()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('drops-media')
      .upload(path, file)

    if (uploadError) {
      setLoading(false)
      return
    }

    const { data: urlData } = supabase.storage
      .from('drops-media')
      .getPublicUrl(path)

    const { data, error } = await supabase
      .from('drops')
      .insert({
        user_id: userId,
        group_id: defaultGroupId || null,
        content: content.trim() || null,
        media_url: urlData.publicUrl,
        drop_type: 'photo',
        visibility,
      })
      .select('*, profiles:user_id(*), groups:group_id(*)')
      .single()

    if (!error && data) {
      setContent('')
      onDropCreated?.(data)
      flash()
    }
    setLoading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const submitVoice = async (blob: Blob) => {
    setLoading(true)
    const path = `${userId}/${Date.now()}.webm`

    const { error: uploadError } = await supabase.storage
      .from('drops-media')
      .upload(path, blob)

    if (uploadError) {
      setLoading(false)
      return
    }

    const { data: urlData } = supabase.storage
      .from('drops-media')
      .getPublicUrl(path)

    const { data, error } = await supabase
      .from('drops')
      .insert({
        user_id: userId,
        group_id: defaultGroupId || null,
        content: content.trim() || null,
        media_url: urlData.publicUrl,
        drop_type: 'voice',
        visibility,
      })
      .select('*, profiles:user_id(*), groups:group_id(*)')
      .single()

    if (!error && data) {
      setContent('')
      onDropCreated?.(data)
      flash()
    }
    setLoading(false)
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={() => setMode('text')}
          className={`px-3 py-1.5 rounded-md text-xs font-body transition-all duration-200 ${
            mode === 'text' ? 'bg-elevated text-gold' : 'text-ash hover:text-stone'
          }`}
        >
          Text
        </button>
        <button
          onClick={() => setMode('voice')}
          className={`px-3 py-1.5 rounded-md text-xs font-body transition-all duration-200 ${
            mode === 'voice' ? 'bg-elevated text-gold' : 'text-ash hover:text-stone'
          }`}
        >
          Voice
        </button>
        <div className="flex-1" />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="text-ash hover:text-gold text-xs font-body transition-colors"
        >
          + Photo
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={submitPhoto}
        />
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Drop something before it disappears..."
        className="input-field min-h-[70px] resize-none mb-3"
        rows={2}
      />

      {mode === 'voice' && (
        <div className="mb-3">
          <VoiceRecorder onRecordingComplete={submitVoice} />
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {!defaultGroupId && (
            <select
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as 'private' | 'group')
              }
              className="bg-elevated border border-line text-stone text-xs font-body rounded-md px-2 py-1.5 outline-none focus:border-gold"
            >
              <option value="private">Private</option>
              <option value="group">Group</option>
            </select>
          )}
          {defaultGroupId && (
            <span className="text-xs text-gold font-body px-2 py-1 bg-gold/5 rounded-md">
              Group drop
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {showSuccess && (
            <span className="text-gold text-xs font-body fade-in">Saved.</span>
          )}
          {mode === 'text' && (
            <button
              onClick={submitText}
              disabled={loading || !content.trim()}
              className="btn-primary text-sm disabled:opacity-50"
            >
              {loading ? '...' : 'Drop'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
