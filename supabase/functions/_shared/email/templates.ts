// Transactional email templates. Plain inline HTML (no external assets), always with a text part.
import { BRAND } from '../brand.ts'

export interface EmailContent {
  subject: string
  html: string
  text: string
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function welcomeEmail(appUrl: string, name?: string | null): EmailContent {
  const hi = name?.trim() ? `Hi ${name.trim()},` : 'Hi there,'
  const research = `${appUrl.replace(/\/$/, '')}/apps/research`
  const text = [
    hi,
    '',
    `Welcome to ${BRAND.name}. Your free plan includes Lite research reports every month.`,
    '',
    'Get the most out of your first report:',
    '1. Start with a specific keyword (e.g. "toddler busy book printable").',
    '2. Check the Opportunity Score breakdown — it explains every criterion.',
    '3. Save the ideas you like and work through the validation checklist.',
    '',
    `Run a report: ${research}`,
    '',
    'Scores are estimates to support your judgment, not a guarantee of sales.',
    'Remember to disclose AI use where marketplace rules require it and review everything before listing.',
    '',
    `— The ${BRAND.name} team`,
  ].join('\n')
  const html = `<!doctype html><html><body style="margin:0;background:#f6f6f6;font-family:Arial,Helvetica,sans-serif;color:#111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:8px;padding:32px">
<tr><td>
<p style="font-weight:bold;margin:0 0 24px">${esc(BRAND.name)}</p>
<p>${esc(hi)}</p>
<p>Welcome to ${esc(BRAND.name)}. Your free plan includes Lite research reports every month.</p>
<p style="margin-bottom:4px">Get the most out of your first report:</p>
<ol style="margin-top:4px;padding-left:20px">
<li>Start with a specific keyword (e.g. “toddler busy book printable”).</li>
<li>Check the Opportunity Score breakdown — it explains every criterion.</li>
<li>Save the ideas you like and work through the validation checklist.</li>
</ol>
<p style="margin:28px 0"><a href="${esc(research)}" style="background:#111;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">Run a report</a></p>
<p style="font-size:12px;color:#666">Scores are estimates to support your judgment, not a guarantee of sales. Remember to disclose AI use where marketplace rules require it and review everything before listing.</p>
<p style="font-size:12px;color:#666">— The ${esc(BRAND.name)} team</p>
</td></tr></table></td></tr></table></body></html>`
  return { subject: `Welcome to ${BRAND.name}`, html, text }
}
