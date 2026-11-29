// Local-only test account for manual/Playwright smoke tests against `supabase start`.
// Never use these values outside the local stack.
export const TEST_USER = {
  email: 'seller1@seller-studio.test',
  password: 'LocalTest#2026',
} as const
