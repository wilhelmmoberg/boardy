'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { toast } from 'sonner'
import { Loader2, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function NewMeetingPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title: '',
    scheduled_at: '',
    location: '',
    meeting_number: '',
  })
  const supabase = createClient()

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title || !form.scheduled_at) {
      toast.error('Titel och datum är obligatoriska')
      return
    }
    setLoading(true)
    try {
      const { data: user } = await supabase.auth.getUser()
      const { data, error } = await supabase
        .from('meetings')
        .insert({
          title: form.title,
          scheduled_at: new Date(form.scheduled_at).toISOString(),
          location: form.location || null,
          meeting_number: form.meeting_number ? parseInt(form.meeting_number) : null,
          created_by: user.user?.id,
          status: 'scheduled',
        })
        .select()
        .single()

      if (error) throw error
      toast.success('Mötet har skapats')
      router.push(`/meetings/${data.id}`)
    } catch {
      toast.error('Kunde inte skapa mötet')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl">
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link href="/meetings">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Tillbaka
          </Link>
        </Button>
        <h1 className="text-2xl font-bold text-slate-900">Nytt styrelsemöte</h1>
        <p className="text-slate-500 mt-1">Fyll i uppgifter om det kommande mötet</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Mötesuppgifter</CardTitle>
          <CardDescription>Grundläggande information om styrelsemötet</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Mötestitel *</Label>
              <Input
                id="title"
                name="title"
                placeholder="t.ex. Styrelsemöte mars 2025"
                value={form.title}
                onChange={handleChange}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="scheduled_at">Datum och tid *</Label>
                <Input
                  id="scheduled_at"
                  name="scheduled_at"
                  type="datetime-local"
                  value={form.scheduled_at}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="meeting_number">Protokollnummer</Label>
                <Input
                  id="meeting_number"
                  name="meeting_number"
                  type="number"
                  placeholder="t.ex. 3"
                  value={form.meeting_number}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Plats</Label>
              <Input
                id="location"
                name="location"
                placeholder="t.ex. Föreningslokalen, plan 1"
                value={form.location}
                onChange={handleChange}
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading}>
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Skapa möte
              </Button>
              <Button variant="outline" type="button" asChild>
                <Link href="/meetings">Avbryt</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
