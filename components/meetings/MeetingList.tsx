'use client'

import Link from 'next/link'
import { Meeting } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { format } from 'date-fns'
import { sv } from 'date-fns/locale'
import { ChevronRight } from 'lucide-react'

const STATUS_LABELS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  scheduled: { label: 'Planerat', variant: 'outline' },
  recording: { label: 'Pågår', variant: 'destructive' },
  transcribing: { label: 'Transkriberas', variant: 'secondary' },
  draft: { label: 'Utkast', variant: 'secondary' },
  review: { label: 'Granskning', variant: 'secondary' },
  signing: { label: 'Signering', variant: 'secondary' },
  completed: { label: 'Klart', variant: 'default' },
}

interface MeetingListProps {
  meetings: Meeting[]
}

export function MeetingList({ meetings }: MeetingListProps) {
  if (meetings.length === 0) {
    return (
      <div className="text-center py-16 text-slate-500">
        <p className="mb-4">Inga möten hittades.</p>
        <Button asChild>
          <Link href="/meetings/new">Skapa ett styrelsemöte</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="rounded-lg border bg-white overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50">
            <TableHead>Titel</TableHead>
            <TableHead>Datum</TableHead>
            <TableHead>Ordförande</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {meetings.map((meeting) => {
            const status = STATUS_LABELS[meeting.status] ?? { label: meeting.status, variant: 'outline' as const }
            return (
              <TableRow key={meeting.id} className="hover:bg-slate-50 cursor-pointer">
                <TableCell>
                  <Link href={`/meetings/${meeting.id}`} className="font-medium text-slate-900 hover:underline">
                    {meeting.title}
                  </Link>
                </TableCell>
                <TableCell className="text-slate-500 text-sm">
                  {format(new Date(meeting.scheduled_at), 'd MMMM yyyy', { locale: sv })}
                </TableCell>
                <TableCell className="text-slate-500 text-sm">
                  {(meeting.chairperson as { full_name?: string })?.full_name ?? '—'}
                </TableCell>
                <TableCell>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </TableCell>
                <TableCell>
                  <Link href={`/meetings/${meeting.id}`}>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </Link>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
