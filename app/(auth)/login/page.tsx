import { LoginForm } from '@/components/auth/LoginForm'
import { Building2 } from 'lucide-react'

export default function LoginPage() {
  return (
    <div className="w-full max-w-md px-4">
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <div className="p-3 bg-slate-900 rounded-2xl">
            <Building2 className="h-8 w-8 text-white" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Boardy</h1>
        <p className="text-slate-500 mt-1">Styrelseverktyg för bostadsrättsföreningen</p>
      </div>
      <LoginForm />
    </div>
  )
}
