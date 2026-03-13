import OpenAI from 'openai'
import { ProtokollContent, AgendaItem } from '@/types'
import { emptyProtokoll } from '@/lib/protokoll-template'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const SYSTEM_PROMPT = `Du är en expert på att skriva styrelsemötesprotokoll för svenska bostadsrättsföreningar (BRF).
Din uppgift är att strukturera en transkription från ett styrelsemöte till ett korrekt protokollformat.
Följ alltid formaten och kraven i bostadsrättslagen och lagen om ekonomiska föreningar.

Regler:
- Varje beslut ska börja med "Styrelsen beslutade att..." eller "Styrelsen beslöt..."
- Varje dagordningspunkt ska ha ett nummer (§ 1, § 2, etc.)
- Använd formellt, sakligt språk på svenska
- Identifiera tydliga beslut, diskussioner och frågor från transkriptionen
- Om information saknas, lämna fältet tomt (tom sträng eller tom array)
- Returnera ALLTID giltig JSON utan extra text`

interface GPTProtokollResponse {
  ordforande: string
  sekreterare: string
  plats: string
  startTid: string
  slutTid: string
  narvande: string[]
  justerare: string[]
  dagordning: AgendaItem[]
  ovrigaFragor: string
  nastaMote: string
}

export async function generateProtokollFromTranscript(
  transcript: string,
  meetingInfo?: {
    title?: string
    scheduledAt?: string
    location?: string
    meetingNumber?: number
  }
): Promise<ProtokollContent> {
  const userPrompt = `Här är transkriptionen från ett styrelsemöte i en bostadsrättsförening:

---
${transcript}
---

${meetingInfo ? `Mötestitel: ${meetingInfo.title || 'Styrelsemöte'}
Schemalagt datum: ${meetingInfo.scheduledAt || 'okänt'}
Plats: ${meetingInfo.location || 'okänd'}
Protokollnummer: ${meetingInfo.meetingNumber || 1}` : ''}

Extrahera och strukturera följande information från transkriptionen som JSON:
{
  "ordforande": "Ordförandens namn",
  "sekreterare": "Sekreterarens namn",
  "plats": "Mötesplatsen",
  "startTid": "HH:MM",
  "slutTid": "HH:MM",
  "narvande": ["namn1", "namn2"],
  "justerare": ["namn1"],
  "dagordning": [
    {
      "nummer": 1,
      "rubrik": "Mötets öppnande",
      "diskussion": "Ordföranden öppnade mötet...",
      "beslut": ""
    },
    {
      "nummer": 2,
      "rubrik": "Rubrik för ärendepunkt",
      "diskussion": "Diskussion och bakgrund...",
      "beslut": "Styrelsen beslutade att..."
    }
  ],
  "ovrigaFragor": "Anteckningar från övriga frågor",
  "nastaMote": "Nästa möte hålls den..."
}

Returnera BARA JSON, ingen annan text.`

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.1,
    response_format: { type: 'json_object' },
  })

  const rawContent = completion.choices[0]?.message?.content
  if (!rawContent) throw new Error('AI returnerade inget svar')

  let parsed: GPTProtokollResponse
  try {
    parsed = JSON.parse(rawContent)
  } catch {
    throw new Error('AI returnerade ogiltigt JSON-format')
  }

  const base = emptyProtokoll()
  const now = new Date()

  return {
    ...base,
    ordforande: parsed.ordforande || '',
    sekreterare: parsed.sekreterare || '',
    plats: parsed.plats || meetingInfo?.location || '',
    startTid: parsed.startTid || '',
    slutTid: parsed.slutTid || '',
    datum: meetingInfo?.scheduledAt
      ? new Date(meetingInfo.scheduledAt).toISOString().split('T')[0]
      : now.toISOString().split('T')[0],
    motesNummer: meetingInfo?.meetingNumber || 1,
    narvande: parsed.narvande || [],
    justerare: parsed.justerare || [],
    dagordning: parsed.dagordning || [],
    ovrigaFragor: parsed.ovrigaFragor || '',
    nastaMote: parsed.nastaMote || '',
    signaturDatum: now.toISOString().split('T')[0],
  }
}
