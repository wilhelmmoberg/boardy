import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { sendApprovalEmails } from '@/lib/google/gmail'
import { renderProtokollHTML } from '@/lib/protokoll-template'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { meetingId, action } = body

  if (action === 'send_approval') {
    const serviceSupabase = await createServiceClient()

    // Get meeting + protokoll + attendees
    const { data: meeting } = await serviceSupabase
      .from('meetings')
      .select('*, attendees:meeting_attendees(member:board_members(id,email,full_name))')
      .eq('id', meetingId)
      .single()

    if (!meeting) return NextResponse.json({ error: 'Mötet hittades inte' }, { status: 404 })

    const { data: protokoll } = await serviceSupabase
      .from('protokoll')
      .select('*')
      .eq('meeting_id', meetingId)
      .single()

    if (!protokoll) {
      return NextResponse.json({ error: 'Protokollet hittades inte. Spara det först.' }, { status: 404 })
    }

    // Get all board members who attended + add chairperson/secretary
    const members: Array<{ id: string; email: string; full_name: string }> = []
    const seenIds = new Set<string>()

    for (const att of meeting.attendees ?? []) {
      const m = att.member as { id: string; email: string; full_name: string }
      if (m && !seenIds.has(m.id)) {
        members.push(m)
        seenIds.add(m.id)
      }
    }

    if (members.length === 0) {
      // Fall back to all board members
      const { data: allMembers } = await serviceSupabase.from('board_members').select('*')
      members.push(...(allMembers ?? []))
    }

    // Delete old approvals and create new ones
    await serviceSupabase.from('protokoll_approvals').delete().eq('protokoll_id', protokoll.id)

    const approvalInserts = members.map((m) => ({
      protokoll_id: protokoll.id,
      member_id: m.id,
      approved: null,
    }))

    const { data: newApprovals } = await serviceSupabase
      .from('protokoll_approvals')
      .insert(approvalInserts)
      .select()

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const protokollHtml = renderProtokollHTML(protokoll.content)

    const recipients = members.map((m, i) => ({
      name: m.full_name,
      email: m.email,
      token: newApprovals?.[i]?.token ?? '',
    }))

    try {
      await sendApprovalEmails({
        recipients,
        meetingTitle: meeting.title,
        protokollHtml,
        appUrl,
      })
    } catch (emailErr) {
      const msg = emailErr instanceof Error ? emailErr.message : 'E-postfel'
      return NextResponse.json(
        { error: `Protokollet sparades men e-post misslyckades: ${msg}` },
        { status: 500 },
      )
    }

    // Update protokoll status to review
    await serviceSupabase
      .from('protokoll')
      .update({ status: 'review' })
      .eq('id', protokoll.id)

    await serviceSupabase
      .from('meetings')
      .update({ status: 'review' })
      .eq('id', meetingId)

    return NextResponse.json({ success: true, sentTo: recipients.map((r) => r.email) })
  }

  return NextResponse.json({ error: 'Okänd åtgärd' }, { status: 400 })
}
