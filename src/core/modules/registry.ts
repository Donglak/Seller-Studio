// Single source of truth for the six product modules on the frontend.
// Slugs must match `public.modules.slug` in the database seed.
export type ModuleStatus = 'active' | 'planned' | 'disabled'

export interface ModuleDef {
  slug: string
  code: string
  name: string
  path: string
  status: ModuleStatus
  summary: string
}

export const MODULES: readonly ModuleDef[] = [
  { slug: 'research', code: 'APP01', name: 'Opportunity Finder', path: '/apps/research', status: 'active', summary: 'Find and evaluate digital product opportunities.' },
  { slug: 'product-factory', code: 'APP02', name: 'Product Factory', path: '/apps/product-factory', status: 'planned', summary: 'Turn ideas into printable product files.' },
  { slug: 'kids-creator', code: 'APP03', name: 'Kids Activity Creator', path: '/apps/kids-creator', status: 'planned', summary: 'Coloring pages, word search, mazes, worksheets.' },
  { slug: 'listing-studio', code: 'APP04', name: 'Listing & Mockup Studio', path: '/apps/listing-studio', status: 'planned', summary: 'Titles, descriptions, 13 tags, mockups.' },
  { slug: 'planner', code: 'APP05', name: 'Planner Generator', path: '/apps/planner', status: 'planned', summary: 'Budget, meal, habit and business planners.' },
  { slug: 'art-studio', code: 'APP06', name: 'Printable Art Studio', path: '/apps/art-studio', status: 'planned', summary: 'Wall art, nursery art, typography posters.' },
]

export function getModule(slug: string): ModuleDef | undefined {
  return MODULES.find((m) => m.slug === slug)
}
