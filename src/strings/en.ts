// All user-facing copy lives here so the UI can be translated later (D-07).
export const t = {
  nav: { dashboard: 'Dashboard', apps: 'Apps', billing: 'Billing', settings: 'Settings' },
  landing: {
    headline: 'Find your next digital product opportunity.',
    sub: 'Research niches, cluster keywords and get an explained opportunity score — then turn ideas into products.',
    cta: 'Try it free',
  },
  dashboard: { welcome: 'Welcome back', credits: 'Credits', recent: 'Recent reports' },
  comingSoon: { badge: 'Coming soon', body: 'This app is not available yet. Join the waitlist to get notified.', cta: 'Join waitlist' },
  disclaimer: 'Scores are an internal evaluation model, not Etsy data, and do not guarantee sales.',
} as const
