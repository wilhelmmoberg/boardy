import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { createSigningDocument, downloadSignedDocument } from '@/lib/scrive/client'
import { uploadFile } from '@/lib/google/drive'
import { sendSignedProtokoll } from '@/lib/google/gmail'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { protokollId } = await request.json()
  if (!protokollId) return NextResponse.json({ error: 'protokollId saknas' }, { status: 400 })

  const serviceSupabase = await createServiceClient()

  const { data: protokoll } = await serviceSupabase
    .from('protokoll')
    .select('*, meeting:meetings(*, attendees:meeting_attendees(member:board_members(*)))')
    .eq('id', protokollId)
    .single()

  if (!protokoll) return NextResponse.json({ error: 'Protokollet hittades inte' }, { status: 404 })
  if (!protokoll.content_html) return NextResponse.json({ error: 'HTML-innehåll saknas' }, { status: 400 })

  const meeting = protokoll.meeting as {
    id: string
    title: string
    attendees: Array<{ member: { email: string; full_name: string } }>
  }

  // Build signatories: ordförande + sekreterare + justerare
  const content = protokoll.content
  const signatoryEmails = new Set<string>()
  const signatories: Array<{ email: string; first?: string; last?: string; role: 'signing_party'; sign_order: number }> = []

  // Get all board members for email lookup
  const { data: members } = await serviceSupabase.from('board_members').select('*')
  const membersByName = new Map((members ?? []).map((m: { full_name: string; email: string }) => [m.full_name.toLowerCase(), m]))

  const addSignatory = (name: string, order: number) => {
    const m = membersByName.get(name.toLowerCase())
    if (m && !signatoryEmails.has(m.email)) {
      signatories.push({ email: m.email, first: m.full_name.split(' ')[0], last: m.full_name.split(' ').slice(1).join(' '), role: 'signing_party', sign_order: order })
      signatoryEmails.add(m.email)
    }
  }

  addSignatory(content.ordforande, 1)
  addSignatory(content.sekreterare, 2)
  content.justerare?.forEach((j: string, i: number) => addSignatory(j, 3 + i))

  if (signatories.length === 0) {
    return NextResponse.json({ error: 'Inga signatärer hittades. Fyll i ordförande och sekreterare i protokollet.' }, { status: 400 })
  }

  try {
    const { documentId, signingUrl } = await createSigningDocument({
      title: `Protokoll — ${meeting.title}`,
      htmlContent: protokoll.content_html,
      signatories,
    })

    await serviceSupabase
      .from('protokoll')
      .update({ scrive_document_id: documentId, status: 'signing' })
      .eq('id', protokollId)

    await serviceSupabase
      .from('meetings')
      .update({ status: 'signing' })
      .eq('id', meeting.id)

    return NextResponse.json({ documentId, signingUrl })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Scrive-fel'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// Webhook from Scrive when signing is complete
export async function PUT(request: NextRequest) {
  const body = await request.json()
  const { document_id } = body

  if (!document_id) return NextResponse.json({ error: 'document_id saknas' }, { status: 400 })

  const serviceSupabase = await createServiceClient()

  const { data: protokoll } = await serviceSupabase
    .from('protokoll')
    .select('*, meeting:meetings(title, attendees:meeting_attendees(member:board_members(*)))')
    .eq('scrive_document_id', document_id)
    .single()

  if (!protokoll) return NextResponse.json({ ok: true })

  try {
    const pdfBuffer = await downloadSignedDocument(document_id)
    const meeting = protokoll.meeting as { title: string; attendees: Array<{ member: { email: string } }> }
    const filename = `Protokoll_${meeting.title.replace(/\s+/g, '_')}_signerat.pdf`

    const { webViewLink } = await uploadFile({
      name: filename,
      content: pdfBuffer,
      mimeType: 'application/pdf',
      folderPath: 'Protokoll',
      year: new Date().getFullYear(),
    })

    await serviceSupabase
      .from('protokoll')
      .update({ status: 'signed', google_drive_url: webViewLink, signed_at: new Date().toISOString() })
      .eq('id', protokoll.id)

    await serviceSupabase
      .from('meetings')
      .update({ status: 'completed' })
      .eq('id', protokoll.meeting_id)

    const recipientEmails = meeting.attendees.map((a) => a.member?.email).filter(Boolean) as string[]
    await sendSignedProtokoll({
      recipients: recipientEmails,
      meetingTitle: meeting.title,
      driveUrl: webViewLink,
    })
  } catch (err) {
    console.error('Scrive webhook error:', err)
  }

  return NextResponse.json({ ok: true })
}
