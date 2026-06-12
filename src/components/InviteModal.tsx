'use client'

import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Props {
  groupId: string
  onClose: () => void
}

export function InviteModal({ groupId, onClose }: Props) {
  const supabase = useMemo(() => createClient(), [])
  const [link, setLink] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const generateLink = async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    const code =
      Math.random().toString(36).substring(2, 10) +
      Math.random().toString(36).substring(2, 10)

    const { error } = await supabase.from('invites').insert({
      group_id: groupId,
      invited_by: user.id,
      code,
    })

    if (error) {
      setLoading(false)
      return
    }

    const url = `${window.location.origin}/invite/${code}`
    setLink(url)
    setLoading(false)
  }

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className="fixed inset-0 bg-night/80 backdrop-blur-sm flex items-center justify-center z-50 px-4"
      onClick={onClose}
    >
      <div className="card max-w-md w-full" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl text-cream font-light">
            Invite to Vault
          </h2>
          <button
            onClick={onClose}
            className="text-ash hover:text-cream text-xl leading-none transition-colors"
          >
            ×
          </button>
        </div>

        {!link ? (
          <div>
            <p className="text-stone font-body text-sm mb-6">
              Generate a one-time invite link. It expires in 7 days and can be
              used by one person.
            </p>
            <button
              onClick={generateLink}
              disabled={loading}
              className="btn-primary w-full disabled:opacity-50"
            >
              {loading ? 'Generating...' : 'Generate Invite Link'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-stone font-body text-sm">
              Share this link with someone you trust:
            </p>
            <div className="bg-night rounded-lg p-3 border border-line">
              <p className="text-cream font-body text-xs break-all">{link}</p>
            </div>
            <button onClick={copyToClipboard} className="btn-primary w-full">
              {copied ? 'Copied' : 'Copy Link'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
