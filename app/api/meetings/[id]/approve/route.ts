import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')
  if (!token) {
    return new NextResponse('<h1>Ogiltig länk</h1>', { status: 400, headers: { 'Content-Type': 'text/html' } })
  }

  const supabase = await createServiceClient()

  const { data: approval, error } = await supabase
    .from('protokoll_approvals')
    .select('*, member:board_members(*), protokoll:protokoll(*, meeting:meetings(title))')
    .eq('token', token)
    .single()

  if (error || !approval) {
    return new NextResponse(
      '<html><body><h1>Ogiltig eller utgången länk</h1></body></html>',
      { status: 404, headers: { 'Content-Type': 'text/html' } },
    )
  }

  if (approval.approved) {
    return new NextResponse(
      `<html><head><meta charset="UTF-8"></head><body style="font-family:sans-serif;max-width:500px;margin:80px auto;text-align:center">
        <h2>✓ Du har redan godkänt detta protokoll</h2>
        <p style="color:#64748b">Protokoll: ${(approval.protokoll as { meeting?: { title?: string } })?.meeting?.title ?? ''}</p>
      </body></html>`,
      { headers: { 'Content-Type': 'text/html; charset=UTF-8' } },
    )
  }

  // Mark as approved
  await supabase
    .from('protokoll_approvals')
    .update({ approved: true, approved_at: new Date().toISOString() })
    .eq('token', token)

  const meetingTitle = (approval.protokoll as { meeting?: { title?: string } })?.meeting?.title ?? ''

  return new NextResponse(
    `<html><head><meta charset="UTF-8"></head><body style="font-family:Arial,sans-serif;max-width:500px;margin:80px auto;text-align:center">
      <div style="padding:40px;border:1px solid #e2e8f0;border-radius:12px">
        <div style="font-size:48px;margin-bottom:16px">✅</div>
        <h2 style="color:#1e293b;margin-bottom:8px">Protokollet är godkänt</h2>
        <p style="color:#64748b">Du har godkänt protokollet för mötet:</p>
        <p style="font-weight:bold;color:#1e293b">${meetingTitle}</p>
        <p style="color:#94a3b8;font-size:14px;margin-top:24px">Du kan stänga detta fönster.</p>
      </div>
    </body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=UTF-8' } },
  )
}
