'use client'

import { useState } from 'react'
import { Protokoll, ProtokollContent, AgendaItem } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { Loader2, Plus, Trash2, Save, Send } from 'lucide-react'

interface ProtokollEditorProps {
  meetingId: string
  protokoll?: Protokoll
  onSaved: (protokoll: Protokoll) => void
  onSentForApproval: () => void
}

export function ProtokollEditor({ meetingId, protokoll, onSaved, onSentForApproval }: ProtokollEditorProps) {
  const [content, setContent] = useState<ProtokollContent>(
    protokoll?.content ?? {
      foreningensNamn: '',
      organisationsnummer: '',
      motesNummer: 1,
      datum: new Date().toISOString().split('T')[0],
      startTid: '',
      slutTid: '',
      plats: '',
      ordforande: '',
      sekreterare: '',
      justerare: [],
      narvande: [],
      foregaendeMote: '',
      dagordning: [],
      ovrigaFragor: '',
      nastaMote: '',
      signaturDatum: new Date().toISOString().split('T')[0],
    }
  )
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)

  function updateField<K extends keyof ProtokollContent>(key: K, value: ProtokollContent[K]) {
    setContent((prev) => ({ ...prev, [key]: value }))
  }

  function updateAgendaItem(index: number, field: keyof AgendaItem, value: string | number) {
    setContent((prev) => {
      const dagordning = [...prev.dagordning]
      dagordning[index] = { ...dagordning[index], [field]: value }
      return { ...prev, dagordning }
    })
  }

  function addAgendaItem() {
    setContent((prev) => ({
      ...prev,
      dagordning: [
        ...prev.dagordning,
        { nummer: prev.dagordning.length + 1, rubrik: '', diskussion: '', beslut: '' },
      ],
    }))
  }

  function removeAgendaItem(index: number) {
    setContent((prev) => ({
      ...prev,
      dagordning: prev.dagordning
        .filter((_, i) => i !== index)
        .map((item, i) => ({ ...item, nummer: i + 1 })),
    }))
  }

  async function saveProtokoll() {
    setSaving(true)
    try {
      const res = await fetch(`/api/meetings/${meetingId}/protokoll`, {
        method: protokoll ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Kunde inte spara protokoll')
      onSaved(data.protokoll)
      toast.success('Protokollet har sparats')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function sendForApproval() {
    setSending(true)
    try {
      const res = await fetch(`/api/google/gmail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meetingId, action: 'send_approval' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Kunde inte skicka e-post')
      onSentForApproval()
      toast.success('Protokollet skickat för godkännande!')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Association info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Föreningsinformation</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Föreningens namn</Label>
            <Input
              value={content.foreningensNamn}
              onChange={(e) => updateField('foreningensNamn', e.target.value)}
              placeholder="BRF Exempelföreningen"
            />
          </div>
          <div className="space-y-2">
            <Label>Organisationsnummer</Label>
            <Input
              value={content.organisationsnummer}
              onChange={(e) => updateField('organisationsnummer', e.target.value)}
              placeholder="769600-0000"
            />
          </div>
        </CardContent>
      </Card>

      {/* Meeting metadata */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mötesuppgifter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Protokoll nr</Label>
              <Input
                type="number"
                value={content.motesNummer}
                onChange={(e) => updateField('motesNummer', parseInt(e.target.value) || 1)}
              />
            </div>
            <div className="space-y-2">
              <Label>Datum</Label>
              <Input
                type="date"
                value={content.datum}
                onChange={(e) => updateField('datum', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Starttid</Label>
              <Input
                type="time"
                value={content.startTid}
                onChange={(e) => updateField('startTid', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Sluttid</Label>
              <Input
                type="time"
                value={content.slutTid}
                onChange={(e) => updateField('slutTid', e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Plats</Label>
            <Input
              value={content.plats}
              onChange={(e) => updateField('plats', e.target.value)}
              placeholder="t.ex. Föreningslokalen"
            />
          </div>
        </CardContent>
      </Card>

      {/* Participants */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Deltagare och roller</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Ordförande</Label>
              <Input
                value={content.ordforande}
                onChange={(e) => updateField('ordforande', e.target.value)}
                placeholder="För- och efternamn"
              />
            </div>
            <div className="space-y-2">
              <Label>Sekreterare / Protokollförare</Label>
              <Input
                value={content.sekreterare}
                onChange={(e) => updateField('sekreterare', e.target.value)}
                placeholder="För- och efternamn"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Justerare (en per rad)</Label>
            <Textarea
              value={content.justerare.join('\n')}
              onChange={(e) => updateField('justerare', e.target.value.split('\n').filter(Boolean))}
              placeholder="Anna Andersson&#10;Björn Björnsson"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Övriga närvarande (en per rad)</Label>
            <Textarea
              value={content.narvande.join('\n')}
              onChange={(e) => updateField('narvande', e.target.value.split('\n').filter(Boolean))}
              placeholder="Karin Karlsson&#10;Lars Larsson"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Föregående protokoll</Label>
            <Input
              value={content.foregaendeMote}
              onChange={(e) => updateField('foregaendeMote', e.target.value)}
              placeholder="t.ex. Protokoll nr 2/2025 godkändes utan anmärkning"
            />
          </div>
        </CardContent>
      </Card>

      {/* Agenda items */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Dagordning</CardTitle>
              <CardDescription className="mt-1">Ärendepunkter och beslut</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={addAgendaItem}>
              <Plus className="mr-2 h-4 w-4" />
              Lägg till punkt
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {content.dagordning.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-4">
              Inga dagordningspunkter. Klicka &quot;Lägg till punkt&quot; för att börja.
            </p>
          )}
          {content.dagordning.map((item, index) => (
            <div key={index} className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-slate-600 w-6">§{item.nummer}</span>
                <Input
                  value={item.rubrik}
                  onChange={(e) => updateAgendaItem(index, 'rubrik', e.target.value)}
                  placeholder="Rubrik för ärendepunkten"
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeAgendaItem(index)}
                  className="text-red-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="ml-9 space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs text-slate-500">Diskussion / anteckningar</Label>
                  <Textarea
                    value={item.diskussion}
                    onChange={(e) => updateAgendaItem(index, 'diskussion', e.target.value)}
                    placeholder="Sammanfatta diskussionen…"
                    rows={3}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-slate-500">BESLUT</Label>
                  <Textarea
                    value={item.beslut}
                    onChange={(e) => updateAgendaItem(index, 'beslut', e.target.value)}
                    placeholder="Styrelsen beslutade att…"
                    rows={2}
                    className="text-sm font-medium"
                  />
                </div>
              </div>
              {index < content.dagordning.length - 1 && <Separator />}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Other matters + next meeting */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Avslutning</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Övriga frågor</Label>
            <Textarea
              value={content.ovrigaFragor}
              onChange={(e) => updateField('ovrigaFragor', e.target.value)}
              placeholder="Anteckningar från övriga frågor…"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nästa möte</Label>
              <Input
                value={content.nastaMote ?? ''}
                onChange={(e) => updateField('nastaMote', e.target.value)}
                placeholder="t.ex. 15 april 2025, kl 18:00"
              />
            </div>
            <div className="space-y-2">
              <Label>Datum för justering</Label>
              <Input
                type="date"
                value={content.signaturDatum}
                onChange={(e) => updateField('signaturDatum', e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-3 pb-8">
        <Button onClick={saveProtokoll} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Spara utkast
        </Button>
        <Button variant="outline" onClick={sendForApproval} disabled={sending || !protokoll}>
          {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Skicka för godkännande
        </Button>
      </div>
    </div>
  )
}
