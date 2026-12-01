// POST /functions/v1/claim-report { claim_token } (JWT) — copies a Free Tool report into the
// caller's workspace. Idempotent; no credits charged.
import { corsHeaders, errorJson, json } from '../_shared/http.ts'
import { adminClient, userFromRequest } from '../_shared/supabase.ts'
import { sha256Hex } from '../_shared/crypto.ts'
import { ClaimInput } from '../_shared/funnel/freeTool.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return errorJson(405, 'method_not_allowed', 'Use POST.')

  const user = await userFromRequest(req)
  if (!user) return errorJson(401, 'unauthorized', 'Please sign in.')

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return errorJson(400, 'invalid_input', 'Request body must be JSON.')
  }
  const parsed = ClaimInput.safeParse(body)
  if (!parsed.success) return errorJson(400, 'invalid_input', 'Invalid link.', { field: 'claim_token' })

  const { data, error } = await adminClient().rpc('free_tool_claim', {
    p_user: user.id,
    p_token_hash: await sha256Hex(parsed.data.claim_token),
  })
  if (error) {
    if (error.message.includes('already_claimed')) {
      return errorJson(409, 'already_claimed', 'This report was already saved to another account.')
    }
    if (error.message.includes('claim_not_found')) {
      return errorJson(404, 'claim_not_found', 'This report has expired. Run a new report from your dashboard.')
    }
    console.error('free_tool_claim', error.message)
    return errorJson(500, 'internal', 'Could not save the report. Please try again.')
  }
  return json({ report_id: data as string })
})
