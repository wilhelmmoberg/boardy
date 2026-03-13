import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateProtokollFromTranscript } from '@/lib/openai/protokoll'
import { renderProtokollHTML } from '@/lib/protokoll-template'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()

  // Fetch meeting info for context
  const { data: meeting } = await supabase
    .from('meetings')
    .select('*')
    .eq('id', id)
    .single()

  if (!meeting) return NextResponse.json({ error: 'Mötet hittades inte' }, { status: 404 })

  // If content is provided directly (manual save), use it; otherwise generate from transcript
  if (body.content) {
    const content_html = renderProtokollHTML(body.content)
    const { data: existing } = await supabase
      .from('protokoll')
      .select('id')
      .eq('meeting_id', id)
      .single()

    const { data: protokoll, error } = existing
      ? await supabase
          .from('protokoll')
          .update({ content: body.content, content_html, updated_at: new Date().toISOString() })
          .eq('meeting_id', id)
          .select()
          .single()
      : await supabase
          .from('protokoll')
          .insert({ meeting_id: id, content: body.content, content_html, status: 'draft' })
          .select()
          .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ protokoll })
  }

  // Generate from transcript using AI
  const { transcript } = body
  if (!transcript) return NextResponse.json({ error: 'Transkription eller innehåll saknas' }, { status: 400 })

  try {
    const content = await generateProtokollFromTranscript(transcript, {
      title: meeting.title,
      scheduledAt: meeting.scheduled_at,
      location: meeting.location,
      meetingNumber: meeting.meeting_number,
    })

    const content_html = renderProtokollHTML(content)

    const { data: existing } = await supabase
      .from('protokoll')
      .select('id')
      .eq('meeting_id', id)
      .single()

    const { data: protokoll, error } = existing
      ? await supabase
          .from('protokoll')
          .update({ content, content_html, status: 'draft', updated_at: new Date().toISOString() })
          .eq('meeting_id', id)
          .select()
          .single()
      : await supabase
          .from('protokoll')
          .insert({ meeting_id: id, content, content_html, status: 'draft' })
          .select()
          .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await supabase.from('meetings').update({ status: 'draft' }).eq('id', id)

    return NextResponse.json({ protokoll })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI-generering misslyckades'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { content } = body

  if (!content) return NextResponse.json({ error: 'Innehåll saknas' }, { status: 400 })

  const content_html = renderProtokollHTML(content)

  const { data: protokoll, error } = await supabase
    .from('protokoll')
    .update({ content, content_html, updated_at: new Date().toISOString() })
    .eq('meeting_id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ protokoll })
}
