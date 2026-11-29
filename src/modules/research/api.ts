import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'
import { creditKeys } from '@/core/credits/useCreditBalance'
import { track } from '@/core/analytics/analytics'
import type { StoredReport } from '@/modules/research/schema'

export interface StartResearchBody {
  workspace_id: string
  keyword: string
  category: string
  target_market: string
  target_audience: string
  depth: 'lite' | 'deep'
  pasted_data: string
}

export interface StartResearchResult {
  job_id: string
  project_id: string
  status: 'queued'
  credits_reserved: number
  warnings: string[]
}

export class ResearchApiError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

export const researchKeys = {
  job: (id?: string) => ['research', 'job', id] as const,
  report: (id?: string) => ['research', 'report', id] as const,
  history: (userId?: string) => ['research', 'history', userId] as const,
  allowsDeep: (userId?: string) => ['research', 'allows-deep', userId] as const,
}

/** POST research-generate. Errors are normalized to ResearchApiError with a user-safe message. */
export function useStartResearch() {
  const qc = useQueryClient()
  const { user } = useAuth()
  return useMutation({
    mutationFn: async (body: StartResearchBody): Promise<StartResearchResult> => {
      const { data, error } = await supabase.functions.invoke<StartResearchResult>('research-generate', { body })
      if (error) {
        if (error instanceof FunctionsHttpError) {
          const payload = (await error.context.json().catch(() => null)) as { error?: { code: string; message: string } } | null
          throw new ResearchApiError(payload?.error?.code ?? 'error', payload?.error?.message ?? 'Could not start the report.')
        }
        throw new ResearchApiError('network', 'Could not reach the server. Check your connection and try again.')
      }
      return data!
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: creditKeys.balance(user?.id) })
      void qc.invalidateQueries({ queryKey: creditKeys.history(user?.id) })
    },
  })
}

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed'
const TERMINAL: JobStatus[] = ['completed', 'failed']

/** Job status via Supabase Realtime, with polling as a fallback. */
export function useJob(jobId: string | undefined) {
  const qc = useQueryClient()
  const { user } = useAuth()
  const query = useQuery({
    queryKey: researchKeys.job(jobId),
    enabled: !!jobId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_jobs')
        .select('id, status, job_type, error_message, result_ref, created_at, completed_at')
        .eq('id', jobId!)
        .single()
      if (error) throw error
      return { ...data, status: data.status as JobStatus }
    },
    refetchInterval: (q) => (q.state.data && TERMINAL.includes(q.state.data.status) ? false : 4000),
  })

  useEffect(() => {
    if (!jobId) return
    const channel = supabase
      .channel(`ai_jobs:${jobId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ai_jobs', filter: `id=eq.${jobId}` }, () => {
        void qc.invalidateQueries({ queryKey: researchKeys.job(jobId) })
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [jobId, qc])

  // Refresh credits/history once the job settles (a failure refunds credits).
  const status = query.data?.status
  useEffect(() => {
    if (status && TERMINAL.includes(status)) {
      void qc.invalidateQueries({ queryKey: creditKeys.balance(user?.id) })
      void qc.invalidateQueries({ queryKey: researchKeys.history(user?.id) })
    }
  }, [status, qc, user?.id])

  return query
}

export function useReport(reportId: string | undefined) {
  return useQuery({
    queryKey: researchKeys.report(reportId),
    enabled: !!reportId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('research_reports')
        .select('id, keyword, category, depth, score, model, prompt_version, created_at, report_json')
        .eq('id', reportId!)
        .single()
      if (error) throw error
      return { ...data, report: data.report_json as unknown as StoredReport }
    },
  })
}

export type IdeaData = StoredReport['product_ideas'][number]

/** Ideas saved for a report (rows carry the id needed to save/unsave). */
export function useReportIdeas(reportId: string | undefined) {
  return useQuery({
    queryKey: ['research', 'ideas', reportId],
    enabled: !!reportId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('product_ideas')
        .select('id, title, is_saved, data, position')
        .eq('report_id', reportId!)
        .order('position', { ascending: true, nullsFirst: false })
        .order('title')
      if (error) throw error
      return data.map((r) => ({ ...r, idea: r.data as unknown as IdeaData }))
    },
  })
}

export function useSavedIdeas(limit = 10) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['research', 'saved-ideas', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('product_ideas')
        .select('id, title, keyword, report_id, created_at')
        .eq('is_saved', true)
        .order('created_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      return data
    },
  })
}

export function useToggleSaveIdea(reportId: string | undefined) {
  const qc = useQueryClient()
  const { user } = useAuth()
  return useMutation({
    mutationFn: async ({ id, saved }: { id: string; saved: boolean }) => {
      const { error } = await supabase.from('product_ideas').update({ is_saved: saved }).eq('id', id)
      if (error) throw error
      return saved
    },
    onSuccess: (saved, vars) => {
      void qc.invalidateQueries({ queryKey: ['research', 'ideas', reportId] })
      void qc.invalidateQueries({ queryKey: ['research', 'saved-ideas', user?.id] })
      if (saved) void track('idea_saved', { idea_id: vars.id }, user?.id)
    },
  })
}

export function useResearchHistory(limit = 20) {
  const { user } = useAuth()
  return useQuery({
    queryKey: researchKeys.history(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('research_reports')
        .select('id, keyword, category, depth, score, created_at')
        .order('created_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      return data
    },
  })
}

export function useAllowsDeep() {
  const { user } = useAuth()
  return useQuery({
    queryKey: researchKeys.allowsDeep(user?.id),
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_allows_deep')
      if (error) throw error
      return Boolean(data)
    },
  })
}
