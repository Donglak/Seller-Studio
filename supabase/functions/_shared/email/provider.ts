// Email sending behind a provider interface. EMAIL_PROVIDER = resend | mailpit (local) | console.
import type { EmailContent } from './templates.ts'

export interface EmailMessage extends EmailContent {
  to: string
}

export interface EmailProvider {
  readonly name: string
  /** Returns the provider message id. Throws on failure. */
  send(msg: EmailMessage): Promise<string>
}

export class ResendProvider implements EmailProvider {
  readonly name = 'resend'
  private readonly apiKey: string
  private readonly from: string
  constructor(apiKey: string, from: string) {
    this.apiKey = apiKey
    this.from = from
  }
  async send(msg: EmailMessage): Promise<string> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: this.from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
    })
    const json = (await res.json().catch(() => null)) as { id?: string; name?: string } | null
    if (!res.ok || !json?.id) throw new Error(`resend ${res.status} ${json?.name ?? ''}`)
    return json.id
  }
}

/** Local stack: Mailpit's send API (messages show up at http://127.0.0.1:54324). */
export class MailpitProvider implements EmailProvider {
  readonly name = 'mailpit'
  private readonly url: string
  private readonly from: string
  constructor(url: string, from: string) {
    this.url = url.replace(/\/$/, '')
    this.from = from
  }
  async send(msg: EmailMessage): Promise<string> {
    const [, name, email] = /^(?:(.*?)\s*<)?([^<>\s]+@[^<>\s]+)>?$/.exec(this.from) ?? []
    const res = await fetch(`${this.url}/api/v1/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        From: { Email: email ?? this.from, Name: name ?? '' }, To: [{ Email: msg.to }],
        Subject: msg.subject, HTML: msg.html, Text: msg.text,
      }),
    })
    const json = (await res.json().catch(() => null)) as { ID?: string } | null
    if (!res.ok || !json?.ID) throw new Error(`mailpit ${res.status}`)
    return json.ID
  }
}

export class ConsoleProvider implements EmailProvider {
  readonly name = 'console'
  send(msg: EmailMessage): Promise<string> {
    console.log(`[email:console] to=${msg.to.replace(/(^.).*(@.*$)/, '$1***$2')} subject="${msg.subject}"`)
    return Promise.resolve(`console_${crypto.randomUUID()}`)
  }
}

export function emailProviderFromEnv(get: (k: string) => string | undefined): EmailProvider {
  const from = get('EMAIL_FROM') || 'Seller Studio <hello@example.com>'
  switch (get('EMAIL_PROVIDER')) {
    case 'resend': {
      const key = get('RESEND_API_KEY')
      if (!key) throw new Error('RESEND_API_KEY missing')
      return new ResendProvider(key, from)
    }
    case 'mailpit':
      return new MailpitProvider(get('MAILPIT_URL') || 'http://supabase_inbucket_etsy-seller-os:8025', from)
    default:
      return new ConsoleProvider()
  }
}
