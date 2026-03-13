export type MemberRole = 'ordforande' | 'sekreterare' | 'kassör' | 'ledamot' | 'suppleant'

export interface BoardMember {
  id: string
  email: string
  full_name: string
  role: MemberRole
  phone?: string
  created_at: string
}

export type MeetingStatus =
  | 'scheduled'
  | 'recording'
  | 'transcribing'
  | 'draft'
  | 'review'
  | 'signing'
  | 'completed'

export interface Meeting {
  id: string
  title: string
  meeting_number?: number
  scheduled_at: string
  started_at?: string
  ended_at?: string
  location?: string
  chairperson_id?: string
  secretary_id?: string
  status: MeetingStatus
  recording_url?: string
  transcript?: string
  created_at: string
  created_by?: string
  chairperson?: BoardMember
  secretary?: BoardMember
  attendees?: MeetingAttendee[]
  protokoll?: Protokoll
}

export interface MeetingAttendee {
  id: string
  meeting_id: string
  member_id: string
  attended: boolean
  member?: BoardMember
}

export interface AgendaItem {
  nummer: number
  rubrik: string
  diskussion: string
  beslut: string
}

export interface ProtokollContent {
  foreningensNamn: string
  organisationsnummer: string
  motesNummer: number
  datum: string
  startTid: string
  slutTid: string
  plats: string
  ordforande: string
  sekreterare: string
  justerare: string[]
  narvande: string[]
  foregaendeMote: string
  dagordning: AgendaItem[]
  ovrigaFragor: string
  nastaMote?: string
  signaturDatum: string
}

export type ProtokollStatus = 'draft' | 'review' | 'signing' | 'signed'

export interface Protokoll {
  id: string
  meeting_id: string
  content: ProtokollContent
  content_html?: string
  status: ProtokollStatus
  google_drive_url?: string
  scrive_document_id?: string
  signed_at?: string
  created_at: string
  updated_at: string
}

export interface ProtokollApproval {
  id: string
  protokoll_id: string
  member_id: string
  approved?: boolean
  approved_at?: string
  token: string
  member?: BoardMember
}

export type DocumentCategory = 'offert' | 'kontrakt' | 'kvitto' | 'protokoll' | 'stadgar' | 'other'

export interface Document {
  id: string
  name: string
  description?: string
  category: DocumentCategory
  file_url?: string
  file_size?: number
  mime_type?: string
  google_drive_id?: string
  folder_path?: string
  year?: number
  uploaded_by?: string
  created_at: string
  uploader?: BoardMember
}
