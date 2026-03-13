'use client'

import Link from 'next/link'
import { Meeting } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDistanceToNow } from 'date-fns'
import { sv } from 'date-fns/locale'
import { CalendarDays, ChevronRight } from 'lucide-react'

const STATUS_LABELS: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  scheduled: { label: 'Planerat', variant: 'outline' },
  recording: { label: 'Pågår', variant: 'destructive' },
  transcribing: { label: 'Transkriberas', variant: 'secondary' },
  draft: { label: 'Utkast', variant: 'secondary' },
  review: { label: 'Granskning', variant: 'secondary' },
  signing: { label: 'Signering', variant: 'secondary' },
  completed: { label: 'Klart', variant: 'default' },
}

interface RecentMeetingsProps {
  meetings: Meeting[]
}

export function RecentMeetings({ meetings }: RecentMeetingsProps) {
  if (meetings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Senaste styrelsemöten</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500 text-center py-8">
            Inga möten registrerade ännu.{' '}
            <Link href="/meetings/new" className="text-slate-900 underline underline-offset-2">
              Skapa ett nytt möte
            </Link>
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Senaste styrelsemöten</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {meetings.map((meeting) => {
          const status = STATUS_LABELS[meeting.status] ?? { label: meeting.status, variant: 'outline' as const }
          return (
            <Link
              key={meeting.id}
              href={`/meetings/${meeting.id}`}
              className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 rounded-lg">
                  <CalendarDays className="h-4 w-4 text-slate-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">{meeting.title}</p>
                  <p className="text-xs text-slate-500">
                    {formatDistanceToNow(new Date(meeting.scheduled_at), {
                      addSuffix: true,
                      locale: sv,
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={status.variant}>{status.label}</Badge>
                <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </Link>
          )
        })}
        <div className="pt-2">
          <Link
            href="/meetings"
            className="text-sm text-slate-500 hover:text-slate-900 transition-colors"
          >
            Visa alla möten →
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
