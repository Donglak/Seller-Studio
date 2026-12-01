// POST /functions/v1/free-tool-lead { claim_token, email } — email gate of the Free Tool.
// Stores the lead (source free_tool). The browser then requests the magic link via Supabase Auth.
import { corsHeaders, errorJson, json } from '../_shared/http.ts'
import { adminClient } from '../_shared/supabase.ts'
import { sha256Hex } from '../_shared/crypto.ts'
import { LeadInput } from '../_shared/funnel/freeTool.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return errorJson(405, 'method_not_allowed', 'Use POST.')

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return errorJson(400, 'invalid_input', 'Request body must be JSON.')
  }
  const parsed = LeadInput.safeParse(body)
  if (!parsed.success) {
    return errorJson(400, 'invalid_input', parsed.error.issues[0]?.message ?? 'Invalid input.', {
      field: parsed.error.issues[0]?.path.join('.'),
    })
  }

  const { error } = await adminClient().rpc('free_tool_set_lead', {
    p_token_hash: await sha256Hex(parsed.data.claim_token),
    p_email: parsed.data.email,
  })
  if (error) {
    if (error.message.includes('claim_not_found')) {
      return errorJson(404, 'claim_not_found', 'This report has expired. Run a new free report.')
    }
    console.error('free_tool_set_lead', error.message)
    return errorJson(500, 'internal', 'Could not save your email. Please try again.')
  }
  return json({ ok: true })
})
