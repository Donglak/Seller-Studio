import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'
import { useCurrentWorkspace, useRenameWorkspace } from '@/core/workspace/useWorkspace'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormMessage } from '@/pages/auth/AuthCard'
import { t } from '@/strings/en'

function useProfile() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['profile', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, email, full_name').single()
      if (error) throw error
      return data
    },
  })
}

export function SettingsPage() {
  const qc = useQueryClient()
  const profile = useProfile()
  const workspace = useCurrentWorkspace()
  const rename = useRenameWorkspace()

  const [fullName, setFullName] = useState('')
  const [wsName, setWsName] = useState('')
  useEffect(() => setFullName(profile.data?.full_name ?? ''), [profile.data?.full_name])
  useEffect(() => setWsName(workspace.data?.name ?? ''), [workspace.data?.name])

  const saveProfile = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('profiles').update({ full_name: fullName.trim() || null }).eq('id', profile.data!.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  })

  function onProfile(e: FormEvent) {
    e.preventDefault()
    saveProfile.mutate()
  }

  function onWorkspace(e: FormEvent) {
    e.preventDefault()
    const name = wsName.trim()
    if (!workspace.data || !name) return
    rename.mutate({ id: workspace.data.id, name: name.slice(0, 80) })
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">{t.settings.title}</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">{t.settings.profile}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onProfile} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t.settings.email}</Label>
              <Input id="email" value={profile.data?.email ?? ''} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="full-name">{t.settings.fullName}</Label>
              <Input id="full-name" value={fullName} maxLength={80} onChange={(e) => setFullName(e.target.value)} />
            </div>
            {saveProfile.isError && <FormMessage kind="error">{(saveProfile.error as Error).message}</FormMessage>}
            {saveProfile.isSuccess && <FormMessage kind="success">{t.settings.saved}</FormMessage>}
            <Button type="submit" disabled={saveProfile.isPending || !profile.data}>{t.settings.save}</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t.settings.workspace}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onWorkspace} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ws-name">{t.settings.workspaceName}</Label>
              <Input id="ws-name" value={wsName} maxLength={80} onChange={(e) => setWsName(e.target.value)} />
            </div>
            {rename.isError && <FormMessage kind="error">{(rename.error as Error).message}</FormMessage>}
            {rename.isSuccess && <FormMessage kind="success">{t.settings.saved}</FormMessage>}
            <Button type="submit" disabled={rename.isPending || !workspace.data}>{t.settings.save}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
