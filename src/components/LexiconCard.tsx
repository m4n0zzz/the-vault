'use client'

import Link from 'next/link'
import { formatRelativeTime } from '@/lib/utils'
import type { LexiconEntry } from '@/lib/types'

interface Props {
  entry: LexiconEntry
  groupId: string
}

export function LexiconCard({ entry, groupId }: Props) {
  return (
    <Link
      href={`/app/groups/${groupId}/lexicon/${entry.id}`}
      className="card hover:border-gold/25 group cursor-pointer block"
    >
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-lg bg-gold/10 flex items-center justify-center text-gold font-display text-lg shrink-0">
          &ldquo;
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-xl text-cream group-hover:text-gold transition-colors duration-200 truncate">
            {entry.phrase}
          </h3>
          <p className="text-stone font-body text-sm mt-1 line-clamp-2">
            {entry.meaning}
          </p>
          <div className="flex items-center gap-3 mt-3">
            {entry.first_used_date && (
              <span className="text-xs text-ash font-body">
                First used {entry.first_used_date}
              </span>
            )}
            {entry.profiles?.display_name && (
              <span className="text-xs text-ash font-body">
                by {entry.profiles.display_name}
              </span>
            )}
            <span className="text-xs text-ash font-body ml-auto">
              {formatRelativeTime(entry.created_at)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
