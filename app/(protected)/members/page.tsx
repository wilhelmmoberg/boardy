import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Mail, Phone, Shield } from 'lucide-react'

const ROLE_LABELS: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  ordforande: { label: 'Ordförande', variant: 'default' },
  sekreterare: { label: 'Sekreterare', variant: 'default' },
  kassör: { label: 'Kassör', variant: 'default' },
  ledamot: { label: 'Ledamot', variant: 'secondary' },
  suppleant: { label: 'Suppleant', variant: 'outline' },
}

export default async function MembersPage() {
  const supabase = await createClient()
  const { data: members } = await supabase
    .from('board_members')
    .select('*')
    .order('role', { ascending: true })

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Styrelseledamöter</h1>
        <p className="text-slate-500 mt-1">Registrerade styrelsemedlemmar i föreningen</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Styrelsen ({members?.length ?? 0} ledamöter)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!members || members.length === 0 ? (
            <p className="text-center py-8 text-slate-500 text-sm">
              Inga ledamöter registrerade. Ledamöter skapas automatiskt när de loggar in.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Namn</TableHead>
                  <TableHead>Roll</TableHead>
                  <TableHead>E-post</TableHead>
                  <TableHead>Telefon</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => {
                  const role = ROLE_LABELS[member.role] ?? { label: member.role, variant: 'outline' as const }
                  return (
                    <TableRow key={member.id} className="hover:bg-slate-50">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-sm font-medium text-slate-600">
                            {member.full_name?.charAt(0).toUpperCase() ?? '?'}
                          </div>
                          <span className="font-medium text-slate-900">{member.full_name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={role.variant}>{role.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <a
                          href={`mailto:${member.email}`}
                          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {member.email}
                        </a>
                      </TableCell>
                      <TableCell>
                        {member.phone ? (
                          <a
                            href={`tel:${member.phone}`}
                            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {member.phone}
                          </a>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
