import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { RecentMeetings } from '@/components/dashboard/RecentMeetings'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarPlus, FolderPlus, Users, FileText } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: meetings } = await supabase
    .from('meetings')
    .select('*, chairperson:board_members!chairperson_id(id,full_name), secretary:board_members!secretary_id(id,full_name)')
    .order('scheduled_at', { ascending: false })
    .limit(5)

  const { count: totalMeetings } = await supabase
    .from('meetings')
    .select('*', { count: 'exact', head: true })

  const { count: totalDocuments } = await supabase
    .from('documents')
    .select('*', { count: 'exact', head: true })

  const { count: totalMembers } = await supabase
    .from('board_members')
    .select('*', { count: 'exact', head: true })

  const { count: pendingApprovals } = await supabase
    .from('protokoll_approvals')
    .select('*', { count: 'exact', head: true })
    .is('approved', null)

  const { data: user } = await supabase.auth.getUser()
  const { data: member } = await supabase
    .from('board_members')
    .select('*')
    .eq('id', user.user?.id ?? '')
    .single()

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Välkommen, {member?.full_name ?? 'Styrelseledamot'}
        </h1>
        <p className="text-slate-500 mt-1">Här är en översikt av styrelsearbetet</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500 uppercase tracking-wide">Möten</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">{totalMeetings ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500 uppercase tracking-wide">Dokument</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">{totalDocuments ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500 uppercase tracking-wide">Ledamöter</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">{totalMembers ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500 uppercase tracking-wide">Väntar godkännande</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">{pendingApprovals ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Snabbåtgärder</h2>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/meetings/new">
              <CalendarPlus className="mr-2 h-4 w-4" />
              Nytt styrelsemöte
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/documents">
              <FolderPlus className="mr-2 h-4 w-4" />
              Ladda upp dokument
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/meetings">
              <FileText className="mr-2 h-4 w-4" />
              Alla protokoll
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/members">
              <Users className="mr-2 h-4 w-4" />
              Ledamöter
            </Link>
          </Button>
        </div>
      </div>

      {/* Recent meetings */}
      <RecentMeetings meetings={meetings ?? []} />
    </div>
  )
}
