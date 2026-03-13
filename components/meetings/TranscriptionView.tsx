'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Loader2, FileText, Wand2 } from 'lucide-react'

interface TranscriptionViewProps {
  meetingId: string
  recordingUrl?: string
  transcript?: string
  onTranscriptReady: (text: string) => void
  onProtokollGenerated: () => void
}

export function TranscriptionView({
  meetingId,
  recordingUrl,
  transcript: initialTranscript,
  onTranscriptReady,
  onProtokollGenerated,
}: TranscriptionViewProps) {
  const [transcript, setTranscript] = useState(initialTranscript ?? '')
  const [transcribing, setTranscribing] = useState(false)
  const [generating, setGenerating] = useState(false)

  async function startTranscription() {
    if (!recordingUrl) {
      toast.error('Ingen inspelning tillgänglig. Spela in mötet först.')
      return
    }
    setTranscribing(true)
    try {
      const res = await fetch(`/api/meetings/${meetingId}/transcribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recording_url: recordingUrl }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Transkribering misslyckades')
      setTranscript(data.transcript)
      onTranscriptReady(data.transcript)
      toast.success('Transkribering klar!')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setTranscribing(false)
    }
  }

  async function generateProtokoll() {
    if (!transcript.trim()) {
      toast.error('Lägg till en transkription först')
      return
    }
    setGenerating(true)
    try {
      const res = await fetch(`/api/meetings/${meetingId}/protokoll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Protokollgenerering misslyckades')
      onProtokollGenerated()
      toast.success('Protokollutkast genererat!')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transkription</CardTitle>
        <CardDescription>
          Konvertera inspelningen till text med hjälp av AI (Whisper). Transkriptionen sker på svenska.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!recordingUrl && !initialTranscript && (
          <div className="text-center py-8 text-slate-500 text-sm">
            Spela in mötet först för att kunna transkribera.
          </div>
        )}

        {(recordingUrl || transcript) && (
          <>
            <div className="flex gap-3">
              {recordingUrl && (
                <Button onClick={startTranscription} disabled={transcribing} variant="outline">
                  {transcribing ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Transkriberar…</>
                  ) : (
                    <><FileText className="mr-2 h-4 w-4" />Transkribera inspelning</>
                  )}
                </Button>
              )}
              {transcript && (
                <Button onClick={generateProtokoll} disabled={generating}>
                  {generating ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Genererar protokoll…</>
                  ) : (
                    <><Wand2 className="mr-2 h-4 w-4" />Generera protokollutkast</>
                  )}
                </Button>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Transkription</p>
              <Textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Transkriptionen visas här när den är klar. Du kan redigera texten manuellt."
                rows={12}
                className="font-mono text-sm resize-none"
              />
              <p className="text-xs text-slate-400">
                Du kan redigera transkriptionen manuellt innan du genererar protokollutkastet.
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
