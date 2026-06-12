import type { Drop } from '../lib/types'
import { formatDate } from '../lib/utils'

export function DropCard({ drop }: { drop: Drop }) {
  return (
    <div className="border border-neutral-800 rounded-xl p-5 bg-neutral-950">
      <p className="text-neutral-300 whitespace-pre-wrap">
        {drop.content || 'Media drop'}
      </p>

      <p className="text-neutral-600 text-sm mt-4">
        {formatDate(drop.created_at)} · {drop.visibility}
      </p>
    </div>
  )
}