import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { uploadFile, makePublic } from '@/lib/google/drive'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const name = formData.get('name') as string
  const category = formData.get('category') as string
  const year = formData.get('year') ? parseInt(formData.get('year') as string) : undefined

  if (!file || !name) {
    return NextResponse.json({ error: 'Fil och namn krävs' }, { status: 400 })
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const { id, webViewLink } = await uploadFile({
      name,
      content: buffer,
      mimeType: file.type || 'application/octet-stream',
      folderPath: category,
      year,
    })

    return NextResponse.json({ driveId: id, driveUrl: webViewLink })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Drive-uppladdning misslyckades'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
