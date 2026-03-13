'use client'

import { useState, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { toast } from 'sonner'
import { Mic, Square, Upload, Loader2, PlayCircle, PauseCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AudioRecorderProps {
  meetingId: string
  onRecordingComplete: (url: string) => void
}

type RecorderState = 'idle' | 'recording' | 'paused' | 'uploading' | 'done'

export function AudioRecorder({ meetingId, onRecordingComplete }: AudioRecorderProps) {
  const [state, setState] = useState<RecorderState>('idle')
  const [duration, setDuration] = useState(0)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const supabase = createClient()

  const startTimer = useCallback(() => {
    timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)
  }, [])

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm',
      })
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.start(1000)
      mediaRecorderRef.current = recorder
      setState('recording')
      setDuration(0)
      startTimer()
    } catch {
      toast.error('Kunde inte starta inspelning. Kontrollera mikrofontillstånd.')
    }
  }

  function pauseRecording() {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.pause()
      setState('paused')
      stopTimer()
    }
  }

  function resumeRecording() {
    if (mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume()
      setState('recording')
      startTimer()
    }
  }

  async function stopAndUpload() {
    if (!mediaRecorderRef.current) return
    stopTimer()
    setState('uploading')

    mediaRecorderRef.current.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
      const filename = `meetings/${meetingId}/recording-${Date.now()}.webm`

      const { error } = await supabase.storage
        .from('recordings')
        .upload(filename, blob, { contentType: 'audio/webm', upsert: true })

      if (error) {
        toast.error('Kunde inte ladda upp inspelningen: ' + error.message)
        setState('idle')
        return
      }

      const { data: { publicUrl } } = supabase.storage.from('recordings').getPublicUrl(filename)

      // Update meeting with recording URL and status
      await supabase
        .from('meetings')
        .update({ recording_url: publicUrl, status: 'transcribing' })
        .eq('id', meetingId)

      setAudioUrl(publicUrl)
      setState('done')
      onRecordingComplete(publicUrl)
      toast.success('Inspelning uppladdad!')

      // Stop all audio tracks
      mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop())
    }
    mediaRecorderRef.current.stop()
  }

  function formatDuration(secs: number) {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mötesinspegling</CardTitle>
        <CardDescription>
          Spela in styrelsemötet direkt i webbläsaren. Inspelningen laddas upp och transkriberas automatiskt.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-6 py-6">
          {/* Recording indicator */}
          <div className="relative">
            <div
              className={cn(
                'h-24 w-24 rounded-full flex items-center justify-center transition-all',
                state === 'recording'
                  ? 'bg-red-50 ring-4 ring-red-200 ring-offset-2 animate-pulse'
                  : state === 'paused'
                    ? 'bg-yellow-50 ring-4 ring-yellow-200'
                    : 'bg-slate-50',
              )}
            >
              <Mic
                className={cn(
                  'h-10 w-10 transition-colors',
                  state === 'recording' ? 'text-red-500' : state === 'paused' ? 'text-yellow-500' : 'text-slate-400',
                )}
              />
            </div>
          </div>

          {/* Timer */}
          {(state === 'recording' || state === 'paused') && (
            <div className="text-center">
              <p
                className={cn(
                  'text-3xl font-mono font-semibold',
                  state === 'recording' ? 'text-red-500' : 'text-yellow-500',
                )}
              >
                {formatDuration(duration)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {state === 'recording' ? 'Spelar in…' : 'Pausad'}
              </p>
            </div>
          )}

          {/* Controls */}
          <div className="flex gap-3">
            {state === 'idle' && (
              <Button onClick={startRecording} size="lg" className="bg-red-500 hover:bg-red-600 text-white">
                <Mic className="mr-2 h-5 w-5" />
                Starta inspelning
              </Button>
            )}

            {state === 'recording' && (
              <>
                <Button onClick={pauseRecording} variant="outline" size="lg">
                  <PauseCircle className="mr-2 h-5 w-5" />
                  Pausa
                </Button>
                <Button onClick={stopAndUpload} size="lg" variant="destructive">
                  <Square className="mr-2 h-5 w-5" />
                  Stoppa & spara
                </Button>
              </>
            )}

            {state === 'paused' && (
              <>
                <Button onClick={resumeRecording} size="lg">
                  <PlayCircle className="mr-2 h-5 w-5" />
                  Fortsätt
                </Button>
                <Button onClick={stopAndUpload} size="lg" variant="destructive">
                  <Upload className="mr-2 h-5 w-5" />
                  Avsluta & ladda upp
                </Button>
              </>
            )}

            {state === 'uploading' && (
              <Button disabled size="lg">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Laddar upp…
              </Button>
            )}

            {state === 'done' && audioUrl && (
              <div className="text-center space-y-3 w-full">
                <p className="text-sm text-green-600 font-medium">✓ Inspelning sparad</p>
                <audio controls src={audioUrl} className="w-full" />
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
