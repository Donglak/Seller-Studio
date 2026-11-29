import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'

export const workspaceKeys = {
  current: (userId?: string) => ['workspace', 'current', userId] as const,
  projects: (workspaceId?: string, moduleSlug?: string) => ['projects', workspaceId, moduleSlug ?? 'all'] as const,
}

/**
 * The user's active workspace. R1.0 has exactly one (created on sign-up);
 * multi-workspace selection is a later feature (FR-002).
 */
export function useCurrentWorkspace() {
  const { user } = useAuth()
  return useQuery({
    queryKey: workspaceKeys.current(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workspaces')
        .select('id, name, owner_id, created_at')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function useRenameWorkspace() {
  const qc = useQueryClient()
  const { user } = useAuth()
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from('workspaces').update({ name }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: workspaceKeys.current(user?.id) }),
  })
}

/** Projects in a workspace, optionally filtered to one module. */
export function useProjects(workspaceId: string | undefined, moduleSlug?: string) {
  return useQuery({
    queryKey: workspaceKeys.projects(workspaceId, moduleSlug),
    enabled: !!workspaceId,
    queryFn: async () => {
      let q = supabase
        .from('projects')
        .select('id, title, status, updated_at, modules!inner(slug)')
        .eq('workspace_id', workspaceId!)
        .order('updated_at', { ascending: false })
        .limit(20)
      if (moduleSlug) q = q.eq('modules.slug', moduleSlug)
      const { data, error } = await q
      if (error) throw error
      return data
    },
  })
}
