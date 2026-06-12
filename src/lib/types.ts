export interface Profile {
  id: string
  email: string | null
  display_name: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface Group {
  id: string
  name: string
  description: string | null
  created_by: string
  created_at: string
  updated_at: string
}

export interface GroupMember {
  id: string
  group_id: string
  user_id: string
  role: 'owner' | 'member'
  joined_at: string
  profiles?: Profile
}

export interface Drop {
  id: string
  user_id: string
  group_id: string | null
  content: string | null
  media_url: string | null
  drop_type: 'text' | 'photo' | 'voice'
  visibility: 'private' | 'group'
  created_at: string
  updated_at: string
  profiles?: Profile
  groups?: Group
}

export interface LexiconEntry {
  id: string
  group_id: string
  created_by: string
  phrase: string
  meaning: string
  origin_story: string | null
  first_used_date: string | null
  people_involved: string[]
  created_at: string
  updated_at: string
  profiles?: Profile
}

export interface LexiconReaction {
  id: string
  entry_id: string
  user_id: string
  emoji: string
  created_at: string
  profiles?: Profile
}

export interface LexiconComment {
  id: string
  entry_id: string
  user_id: string
  content: string
  created_at: string
  profiles?: Profile
}

export interface Invite {
  id: string
  group_id: string
  invited_by: string
  code: string
  used: boolean
  used_by: string | null
  created_at: string
  expires_at: string
  groups?: Group
}
