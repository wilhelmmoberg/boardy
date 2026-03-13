import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { transcribeAudio } from '@/lib/openai/whisper'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { recording_url } = body

  if (!recording_url) {
    return NextResponse.json({ error: 'Inspelnings-URL saknas' }, { status: 400 })
  }

  try {
    // Update status to transcribing
    await supabase.from('meetings').update({ status: 'transcribing' }).eq('id', id)

    const transcript = await transcribeAudio(recording_url)

    // Save transcript and update status
    await supabase
      .from('meetings')
      .update({ transcript, status: 'draft' })
      .eq('id', id)

    return NextResponse.json({ transcript })
  } catch (error) {
    await supabase.from('meetings').update({ status: 'transcribing' }).eq('id', id)
    const message = error instanceof Error ? error.message : 'Transkribering misslyckades'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
