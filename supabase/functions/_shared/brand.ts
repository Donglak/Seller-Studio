// Public brand name is a placeholder (see docs/DECISIONS.md, D-01, D-11).
// "Etsy" must never appear in the public product name or domain.
// Shared by the app (src/config/brand.ts re-exports it) and Edge Functions (emails).
export const BRAND = {
  name: 'Seller Studio',
  tagline: 'From product ideas to a profitable shop.',
  audience: 'for Etsy digital sellers',
  // Set before launch (docs/LAUNCH.md). Shown in legal pages and emails.
  legalName: '[Operator legal name]',
  legalCountry: 'Vietnam',
  supportEmail: 'support@example.com',
} as const
