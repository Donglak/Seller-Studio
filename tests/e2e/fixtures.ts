// Local-only test account for manual/Playwright smoke tests against `supabase start`.
// Never use these values outside the local stack.
export const TEST_USER = {
  email: 'seller1@seller-studio.test',
  password: 'LocalTest#2026',
} as const

// Second account (e.g. buying another plan while TEST_USER keeps its subscription).
export const TEST_USER_2 = {
  email: 'seller2@seller-studio.test',
  password: 'LocalTest#2026b',
} as const
