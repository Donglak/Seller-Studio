// Single source of truth lives with the Edge Function so client and server never drift.
export * from '@shared/research/report.ts'
export { findProtectedTerms, trademarkWarnings } from '@shared/research/trademarks.ts'
