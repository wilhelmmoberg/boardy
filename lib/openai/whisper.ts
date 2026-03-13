import OpenAI from 'openai'
import { createClient } from '@supabase/supabase-js'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

/**
 * Transcribes an audio file from a Supabase Storage URL using OpenAI Whisper.
 * Language is set to Swedish ('sv') for accurate BRF meeting transcription.
 */
export async function transcribeAudio(audioUrl: string): Promise<string> {
  // Download the audio file
  const response = await fetch(audioUrl)
  if (!response.ok) {
    throw new Error(`Kunde inte hämta inspelningen: ${response.statusText}`)
  }

  const buffer = await response.arrayBuffer()
  const blob = new Blob([buffer], { type: 'audio/webm' })

  // OpenAI Whisper expects a File object
  const file = new File([blob], 'recording.webm', { type: 'audio/webm' })

  const transcription = await openai.audio.transcriptions.create({
    file,
    model: 'whisper-1',
    language: 'sv',
    response_format: 'text',
    prompt:
      'Styrelsemöte i en bostadsrättsförening. Deltagare diskuterar förvaltning, ekonomi, renoveringar och föreningsärenden.',
  })

  return transcription as unknown as string
}
