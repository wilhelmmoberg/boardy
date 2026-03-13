import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { MeetingList } from '@/components/meetings/MeetingList'
import { Button } from '@/components/ui/button'
import { CalendarPlus } from 'lucide-react'

export default async function MeetingsPage() {
  const supabase = await createClient()

  const { data: meetings } = await supabase
    .from('meetings')
    .select('*, chairperson:board_members!chairperson_id(id,full_name), secretary:board_members!secretary_id(id,full_name)')
    .order('scheduled_at', { ascending: false })

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Styrelsemöten</h1>
          <p className="text-slate-500 mt-1">Alla registrerade styrelsemöten och protokoll</p>
        </div>
        <Button asChild>
          <Link href="/meetings/new">
            <CalendarPlus className="mr-2 h-4 w-4" />
            Nytt möte
          </Link>
        </Button>
      </div>

      <MeetingList meetings={meetings ?? []} />
    </div>
  )
}
