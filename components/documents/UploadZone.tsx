'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { Upload, Loader2, File } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DocumentCategory } from '@/types'

const CATEGORIES: { value: DocumentCategory; label: string }[] = [
  { value: 'offert', label: 'Offert' },
  { value: 'kontrakt', label: 'Kontrakt' },
  { value: 'kvitto', label: 'Kvitto' },
  { value: 'protokoll', label: 'Protokoll' },
  { value: 'stadgar', label: 'Stadgar' },
  { value: 'other', label: 'Övrigt' },
]

interface UploadZoneProps {
  onUploadComplete: () => void
}

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const [uploading, setUploading] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState<DocumentCategory>('other')
  const [description, setDescription] = useState('')
  const supabase = createClient()

  const onDrop = useCallback((files: File[]) => {
    if (files.length === 0) return
    const file = files[0]
    setPendingFile(file)
    setName(file.name)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024, // 50MB
  })

  async function handleUpload() {
    if (!pendingFile || !name) return
    setUploading(true)
    try {
      const year = new Date().getFullYear()
      const filePath = `documents/${year}/${category}/${Date.now()}_${pendingFile.name}`

      const { error: storageError } = await supabase.storage
        .from('documents')
        .upload(filePath, pendingFile, { contentType: pendingFile.type, upsert: true })

      if (storageError) throw storageError

      const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(filePath)

      // Save to database
      const { error: dbError } = await supabase.from('documents').insert({
        name,
        description: description || null,
        category,
        file_url: publicUrl,
        file_size: pendingFile.size,
        mime_type: pendingFile.type,
        folder_path: category,
        year,
      })
      if (dbError) throw dbError

      // Sync to Google Drive in background
      const formData = new FormData()
      formData.append('file', pendingFile)
      formData.append('name', name)
      formData.append('category', category)
      formData.append('year', String(year))

      fetch('/api/google/drive', { method: 'POST', body: formData })
        .then((res) => res.json())
        .then((data) => {
          if (data.driveId) {
            supabase
              .from('documents')
              .update({ google_drive_id: data.driveId })
              .eq('file_url', publicUrl)
          }
        })
        .catch(console.error)

      toast.success('Dokumentet har laddats upp')
      setPendingFile(null)
      setName('')
      setDescription('')
      setCategory('other')
      onUploadComplete()
    } catch (err) {
      toast.error('Uppladdning misslyckades: ' + (err instanceof Error ? err.message : 'okänt fel'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Ladda upp dokument</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          {...getRootProps()}
          className={cn(
            'border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors',
            isDragActive ? 'border-slate-400 bg-slate-50' : 'border-slate-200 hover:border-slate-300',
            pendingFile ? 'border-green-300 bg-green-50' : '',
          )}
        >
          <input {...getInputProps()} />
          {pendingFile ? (
            <div className="flex flex-col items-center gap-2">
              <File className="h-8 w-8 text-green-500" />
              <p className="text-sm font-medium text-slate-700">{pendingFile.name}</p>
              <p className="text-xs text-slate-400">
                {(pendingFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
              <p className="text-xs text-slate-500">Klicka eller dra för att byta fil</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-slate-400" />
              <p className="text-sm text-slate-600">
                {isDragActive ? 'Släpp filen här…' : 'Dra och släpp filen här, eller klicka för att välja'}
              </p>
              <p className="text-xs text-slate-400">Maximalt 50 MB</p>
            </div>
          )}
        </div>

        {pendingFile && (
          <>
            <div className="space-y-2">
              <Label>Dokumentnamn</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Kategori</Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Beskrivning (valfritt)</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Kort beskrivning…"
                />
              </div>
            </div>
            <Button onClick={handleUpload} disabled={uploading || !name}>
              {uploading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Laddar upp…</>
              ) : (
                <><Upload className="mr-2 h-4 w-4" />Ladda upp</>
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}
