// Legal pages (Terms, Privacy, Refunds). DRAFTS written from how the product actually works — they must be
// reviewed by a qualified lawyer before launch (docs/LAUNCH.md). Set LEGAL_DRAFT = false after that review.
import { BRAND } from '@/config/brand'

export const LEGAL_DRAFT = true
export const LEGAL_UPDATED = '1 December 2026'

export interface LegalSection { heading: string; body: string[] }
export interface LegalDoc { title: string; intro: string; sections: LegalSection[] }

const who = `${BRAND.name} is operated by ${BRAND.legalName} (${BRAND.legalCountry}) ("we", "us").`
const contact = `Questions: ${BRAND.supportEmail}.`

export const legal: Record<'terms' | 'privacy' | 'refunds', LegalDoc> = {
  terms: {
    title: 'Terms of Service',
    intro: `${who} These terms apply when you use ${BRAND.name}, including the free niche report.`,
    sections: [
      { heading: 'What the service does', body: [
        `${BRAND.name} helps sellers of digital products research product ideas: it generates product ideas, keyword clusters, an opportunity score with its reasoning and a validation checklist using AI models.`,
        `${BRAND.name} is not affiliated with, endorsed by or sponsored by Etsy, Inc. We do not access your marketplace account, scrape marketplaces or publish listings for you.`,
      ] },
      { heading: 'AI output and your decisions', body: [
        'Reports are estimates produced by AI from the information you provide. Fields are labelled verified, estimated, AI-generated or unavailable. We never claim search volumes, sales or revenue we do not have.',
        'The opportunity score is an internal evaluation model, not a forecast or a promise of sales. You decide what to make and sell, and you are responsible for checking trademarks, copyright and marketplace rules (including any AI-disclosure rules) before listing.',
      ] },
      { heading: 'Your account', body: [
        'You need a verified email address. Keep your sign-in links and password private; you are responsible for activity on your account.',
        'You must be at least 18 years old, or the age of majority where you live, to create an account.',
      ] },
      { heading: 'Plans, credits and payments', body: [
        'AI features use credits. Each plan includes a monthly allowance that resets at the start of each monthly cycle; unused credits do not roll over and have no cash value.',
        'Paid plans renew automatically until cancelled. You can cancel at any time; access continues until the end of the period you paid for.',
        'Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders and provides customer service for order-related inquiries and returns. Prices are in USD; taxes are calculated by Paddle where applicable.',
      ] },
      { heading: 'Acceptable use', body: [
        'Do not misuse the service: no attempts to break security or limits, automated bulk use of the free tool, reselling access, or using reports to infringe other people’s rights.',
        'We may suspend accounts that break these terms, after notice where reasonable.',
      ] },
      { heading: 'Content and ownership', body: [
        'You keep the rights to what you enter. Subject to these terms and the terms of our AI providers, you may use the reports we generate for your business.',
        'The service itself, its design and code belong to us.',
      ] },
      { heading: 'Availability and liability', body: [
        'We work to keep the service available and accurate but provide it "as is". Features marked "coming soon" are not part of what you pay for until they launch.',
        'To the extent the law allows, our total liability is limited to the amount you paid us in the 12 months before the claim. Nothing limits rights you have under consumer law that cannot be excluded.',
      ] },
      { heading: 'Changes', body: [
        'We may update these terms; we will tell you by email or in the app before material changes take effect. ' + contact,
      ] },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    intro: `${who} This policy explains what we collect and why. We do not sell personal data.`,
    sections: [
      { heading: 'What we collect', body: [
        'Account: email address, optional display name, sign-in records.',
        'Workspace content: the keywords, categories and any data you paste for research, and the reports and ideas generated for you.',
        'Free niche report (without an account): the keyword you enter, a one-way hash of your IP address used only for abuse limits (we never store the IP itself), and your email if you ask for the full report.',
        'Billing: plan, subscription status and payment events from Paddle. Card details are handled by Paddle and never reach us.',
        'Usage: product events (for example "report generated") linked to your account id, and technical error reports.',
      ] },
      { heading: 'Why we use it', body: [
        'To provide the service you asked for (contract), keep it secure and prevent abuse (legitimate interests), process payments and meet legal obligations, and improve the product using aggregated usage data (legitimate interests).',
        'We send account emails only (sign-in links, welcome, billing). Any marketing email would ask for your consent first.',
      ] },
      { heading: 'Cookies and analytics', body: [
        'We use only what the app needs to keep you signed in (stored in your browser). Product analytics run without cookies or persistent identifiers; if you are signed in, events are linked to your account id, never to your email.',
      ] },
      { heading: 'Service providers', body: [
        'Supabase (database, authentication, hosting of our servers), Anthropic (AI models that generate reports — your research inputs are sent to generate the report), Paddle (payments, Merchant of Record), Resend (email delivery), Cloudflare (website hosting and bot protection), PostHog (cookieless product analytics), Sentry (error monitoring).',
        'These providers may process data outside your country, including in the United States, under appropriate safeguards.',
      ] },
      { heading: 'How long we keep it', body: [
        'Account data and workspace content: while your account is open. Free reports that are not saved to an account: deleted within 14 days. Billing records: as long as tax and accounting law requires.',
      ] },
      { heading: 'Your rights', body: [
        `You can ask to access, correct, export or delete your data, or object to processing, by emailing ${BRAND.supportEmail}. We reply within 30 days. You may also complain to your data protection authority.`,
      ] },
      { heading: 'Children', body: ['The service is not intended for anyone under 18.'] },
      { heading: 'Changes', body: ['We will post updates here and tell you about material changes. ' + contact] },
    ],
  },
  refunds: {
    title: 'Refund Policy',
    intro: `Payments for ${BRAND.name} are processed by Paddle.com, our Merchant of Record, which also handles refunds.`,
    sections: [
      { heading: '14-day refund on your first payment', body: [
        'If the service is not right for you, ask for a full refund within 14 days of your first payment for a plan.',
      ] },
      { heading: 'Renewals', body: [
        'Renewal payments can be refunded within 14 days if you have used no more than 10 credits in the new period. Annual plans can be refunded in full within 14 days of the renewal date on the same condition.',
      ] },
      { heading: 'Cancelling', body: [
        'You can cancel at any time from the Billing page. Cancelling stops future renewals; you keep access until the end of the period you paid for.',
      ] },
      { heading: 'How to ask', body: [
        `Use the link in your Paddle receipt or email ${BRAND.supportEmail} with the email address you paid with. Refunds go back to the original payment method; timing depends on your bank.`,
        'This policy does not affect statutory rights you have under consumer law.',
      ] },
    ],
  },
}
