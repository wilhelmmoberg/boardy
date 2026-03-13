'use client'

import { Document, DocumentCategory } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { format } from 'date-fns'
import { sv } from 'date-fns/locale'
import { Download, ExternalLink, FileText, Image, FileCode } from 'lucide-react'

const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  offert: 'Offert',
  kontrakt: 'Kontrakt',
  kvitto: 'Kvitto',
  protokoll: 'Protokoll',
  stadgar: 'Stadgar',
  other: 'Övrigt',
}

function FileIcon({ mimeType }: { mimeType?: string }) {
  if (mimeType?.startsWith('image/')) return <Image className="h-4 w-4 text-slate-400" />
  if (mimeType?.includes('pdf') || mimeType?.includes('word')) return <FileText className="h-4 w-4 text-slate-400" />
  return <FileCode className="h-4 w-4 text-slate-400" />
}

function formatBytes(bytes?: number) {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

interface DocumentListProps {
  documents: Document[]
  selectedCategory?: string
  selectedYear?: number
}

export function DocumentList({ documents, selectedCategory, selectedYear }: DocumentListProps) {
  const filtered = documents.filter((d) => {
    if (selectedCategory && selectedCategory !== 'all' && d.category !== selectedCategory) return false
    if (selectedYear && d.year !== selectedYear) return false
    return true
  })

  if (filtered.length === 0) {
    return (
      <div className="text-center py-16 text-slate-500 text-sm">
        Inga dokument hittades med valda filter.
      </div>
    )
  }

  return (
    <div className="rounded-lg border bg-white overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50">
            <TableHead>Namn</TableHead>
            <TableHead>Kategori</TableHead>
            <TableHead>År</TableHead>
            <TableHead>Storlek</TableHead>
            <TableHead>Uppladdad</TableHead>
            <TableHead className="w-20">Åtgärder</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((doc) => (
            <TableRow key={doc.id} className="hover:bg-slate-50">
              <TableCell>
                <div className="flex items-center gap-2">
                  <FileIcon mimeType={doc.mime_type} />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{doc.name}</p>
                    {doc.description && (
                      <p className="text-xs text-slate-400">{doc.description}</p>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="outline">{CATEGORY_LABELS[doc.category as DocumentCategory] ?? doc.category}</Badge>
              </TableCell>
              <TableCell className="text-sm text-slate-500">{doc.year ?? '—'}</TableCell>
              <TableCell className="text-sm text-slate-500">{formatBytes(doc.file_size)}</TableCell>
              <TableCell className="text-sm text-slate-500">
                {format(new Date(doc.created_at), 'd MMM yyyy', { locale: sv })}
              </TableCell>
              <TableCell>
                <div className="flex gap-1">
                  {doc.file_url && (
                    <Button variant="ghost" size="sm" asChild>
                      <a href={doc.file_url} download target="_blank" rel="noreferrer" title="Ladda ner">
                        <Download className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                  {doc.google_drive_id && (
                    <Button variant="ghost" size="sm" asChild>
                      <a
                        href={`https://drive.google.com/file/d/${doc.google_drive_id}/view`}
                        target="_blank"
                        rel="noreferrer"
                        title="Öppna i Drive"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
