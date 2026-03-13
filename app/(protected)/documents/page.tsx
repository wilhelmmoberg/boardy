'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Document, DocumentCategory } from '@/types'
import { DocumentList } from '@/components/documents/DocumentList'
import { UploadZone } from '@/components/documents/UploadZone'
import { Button } from '@/components/ui/button'
import { Loader2, FolderOpen } from 'lucide-react'

const CATEGORIES: { value: string; label: string }[] = [
  { value: 'all', label: 'Alla' },
  { value: 'offert', label: 'Offerter' },
  { value: 'kontrakt', label: 'Kontrakt' },
  { value: 'kvitto', label: 'Kvitton' },
  { value: 'protokoll', label: 'Protokoll' },
  { value: 'stadgar', label: 'Stadgar' },
  { value: 'other', label: 'Övrigt' },
]

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const supabase = createClient()

  useEffect(() => {
    loadDocuments()
  }, [])

  async function loadDocuments() {
    setLoading(true)
    const { data } = await supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false })
    setDocuments(data ?? [])
    setLoading(false)
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dokument</h1>
        <p className="text-slate-500 mt-1">
          Hantera offerter, kontrakt, kvitton och övriga handlingar
        </p>
      </div>

      <div className="mb-6">
        <UploadZone onUploadComplete={loadDocuments} />
      </div>

      {/* Category filter */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <span className="text-sm font-medium text-slate-600 mr-1">Filtrera:</span>
        {CATEGORIES.map((cat) => (
          <Button
            key={cat.value}
            variant={selectedCategory === cat.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory(cat.value)}
          >
            {cat.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      ) : (
        <DocumentList
          documents={documents}
          selectedCategory={selectedCategory}
        />
      )}
    </div>
  )
}
