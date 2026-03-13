'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Meeting, Protokoll, ProtokollApproval } from '@/types'
import { AudioRecorder } from '@/components/meetings/AudioRecorder'
import { TranscriptionView } from '@/components/meetings/TranscriptionView'
import { ProtokollEditor } from '@/components/meetings/ProtokollEditor'
import { ApprovalStatus } from '@/components/meetings/ApprovalStatus'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'
import { sv } from 'date-fns/locale'

const STATUS_LABELS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  scheduled: { label: 'Planerat', variant: 'outline' },
  recording: { label: 'Spelar in', variant: 'destructive' },
  transcribing: { label: 'Transkriberas', variant: 'secondary' },
  draft: { label: 'Utkast', variant: 'secondary' },
  review: { label: 'Granskning', variant: 'secondary' },
  signing: { label: 'Signering', variant: 'secondary' },
  completed: { label: 'Klart', variant: 'default' },
}

export default function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const supabase = createClient()
  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [protokoll, setProtokoll] = useState<Protokoll | null>(null)
  const [approvals, setApprovals] = useState<ProtokollApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('inspelning')

  useEffect(() => {
    loadData()
  }, [id])

  async function loadData() {
    setLoading(true)
    try {
      const [meetingRes, protokollRes] = await Promise.all([
        supabase
          .from('meetings')
          .select('*, chairperson:board_members!chairperson_id(id,full_name), secretary:board_members!secretary_id(id,full_name), attendees:meeting_attendees(*, member:board_members(*))')
          .eq('id', id)
          .single(),
        supabase
          .from('protokoll')
          .select('*')
          .eq('meeting_id', id)
          .single(),
      ])

      if (meetingRes.error && meetingRes.error.code !== 'PGRST116') throw meetingRes.error
      if (meetingRes.data) setMeeting(meetingRes.data)

      if (!protokollRes.error) {
        setProtokoll(protokollRes.data)
        // Load approvals
        const { data: approvalsData } = await supabase
          .from('protokoll_approvals')
          .select('*, member:board_members(*)')
          .eq('protokoll_id', protokollRes.data.id)
        setApprovals(approvalsData ?? [])
      }
    } catch {
      toast.error('Kunde inte ladda mötesdata')
    } finally {
      setLoading(false)
    }
  }

  function handleRecordingComplete(url: string) {
    setMeeting((prev) => prev ? { ...prev, recording_url: url, status: 'transcribing' } : prev)
    setActiveTab('transkription')
  }

  function handleTranscriptReady(text: string) {
    setMeeting((prev) => prev ? { ...prev, transcript: text } : prev)
  }

  async function handleProtokollGenerated() {
    await loadData()
    setActiveTab('protokoll')
  }

  function handleProtokollSaved(saved: Protokoll) {
    setProtokoll(saved)
  }

  async function handleSentForApproval() {
    await loadData()
    setActiveTab('status')
  }

  function handleSigningStarted() {
    setProtokoll((prev) => prev ? { ...prev, status: 'signing' } : prev)
    setMeeting((prev) => prev ? { ...prev, status: 'signing' } : prev)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    )
  }

  if (!meeting) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-500">Mötet hittades inte.</p>
        <Button asChild className="mt-4">
          <Link href="/meetings">Tillbaka till möten</Link>
        </Button>
      </div>
    )
  }

  const status = STATUS_LABELS[meeting.status] ?? { label: meeting.status, variant: 'outline' as const }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild className="mb-3">
          <Link href="/meetings">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Alla möten
          </Link>
        </Button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{meeting.title}</h1>
            <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
              <span>{format(new Date(meeting.scheduled_at), 'd MMMM yyyy, HH:mm', { locale: sv })}</span>
              {meeting.location && <span>· {meeting.location}</span>}
            </div>
          </div>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="inspelning">Inspelning</TabsTrigger>
          <TabsTrigger value="transkription">Transkription</TabsTrigger>
          <TabsTrigger value="protokoll">Protokoll</TabsTrigger>
          <TabsTrigger value="status">Status</TabsTrigger>
        </TabsList>

        <TabsContent value="inspelning">
          <AudioRecorder
            meetingId={meeting.id}
            onRecordingComplete={handleRecordingComplete}
          />
        </TabsContent>

        <TabsContent value="transkription">
          <TranscriptionView
            meetingId={meeting.id}
            recordingUrl={meeting.recording_url}
            transcript={meeting.transcript}
            onTranscriptReady={handleTranscriptReady}
            onProtokollGenerated={handleProtokollGenerated}
          />
        </TabsContent>

        <TabsContent value="protokoll">
          <ProtokollEditor
            meetingId={meeting.id}
            protokoll={protokoll ?? undefined}
            onSaved={handleProtokollSaved}
            onSentForApproval={handleSentForApproval}
          />
        </TabsContent>

        <TabsContent value="status">
          {protokoll ? (
            <ApprovalStatus
              protokoll={protokoll}
              approvals={approvals}
              onSigningStarted={handleSigningStarted}
            />
          ) : (
            <div className="text-center py-16 text-slate-500 text-sm">
              Skapa ett protokollutkast för att se godkännandestatus.
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
