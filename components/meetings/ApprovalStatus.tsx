'use client'

import { useState } from 'react'
import { ProtokollApproval, Protokoll } from '@/types'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { Loader2, CheckCircle2, Clock, PenLine } from 'lucide-react'

interface ApprovalStatusProps {
  protokoll: Protokoll
  approvals: ProtokollApproval[]
  onSigningStarted: () => void
}

export function ApprovalStatus({ protokoll, approvals, onSigningStarted }: ApprovalStatusProps) {
  const [starting, setStarting] = useState(false)

  const approved = approvals.filter((a) => a.approved === true)
  const allApproved = approvals.length > 0 && approved.length === approvals.length

  async function startSigning() {
    setStarting(true)
    try {
      const res = await fetch('/api/scrive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ protokollId: protokoll.id }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Kunde inte starta signering')
      onSigningStarted()
      toast.success('Signeringsprocess startad via Scrive!')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setStarting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Godkännandestatus</CardTitle>
        <CardDescription>
          Alla ledamöter som fick protokollutkastet behöver godkänna det innan signering.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {approvals.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            Protokollet har inte skickats för granskning ännu.
          </p>
        ) : (
          <>
            <div className="space-y-2">
              {approvals.map((approval) => (
                <div
                  key={approval.id}
                  className="flex items-center justify-between p-3 rounded-lg border"
                >
                  <div className="flex items-center gap-3">
                    {approval.approved === true ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : (
                      <Clock className="h-5 w-5 text-slate-300" />
                    )}
                    <div>
                      <p className="text-sm font-medium">
                        {(approval.member as { full_name?: string })?.full_name ?? 'Ledamot'}
                      </p>
                      {approval.approved_at && (
                        <p className="text-xs text-slate-500">
                          Godkänd {new Date(approval.approved_at).toLocaleDateString('sv-SE')}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge variant={approval.approved === true ? 'default' : 'outline'}>
                    {approval.approved === true ? 'Godkänd' : 'Väntar'}
                  </Badge>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <p className="text-sm text-slate-500 mb-3">
                {approved.length} av {approvals.length} har godkänt
              </p>
              {allApproved && protokoll.status !== 'signing' && protokoll.status !== 'signed' && (
                <Button onClick={startSigning} disabled={starting}>
                  {starting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <PenLine className="mr-2 h-4 w-4" />
                  )}
                  Starta e-signering (Scrive)
                </Button>
              )}
              {(protokoll.status === 'signing' || protokoll.status === 'signed') && (
                <Badge variant={protokoll.status === 'signed' ? 'default' : 'secondary'}>
                  {protokoll.status === 'signed' ? '✓ Signerat' : 'Signering pågår…'}
                </Badge>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
