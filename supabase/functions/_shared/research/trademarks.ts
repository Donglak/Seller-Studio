// Common trademarked / copyrighted terms that get Etsy listings removed.
// Not exhaustive — a warning, not legal advice. Keep lowercase.
const PROTECTED_TERMS = [
  'disney', 'marvel', 'pixar', 'star wars', 'frozen', 'mickey', 'minnie', 'bluey', 'peppa pig',
  'paw patrol', 'pokemon', 'pokémon', 'pikachu', 'hello kitty', 'sanrio', 'barbie', 'harry potter',
  'hogwarts', 'nintendo', 'mario', 'zelda', 'minecraft', 'fortnite', 'roblox', 'lego', 'sesame street',
  'cocomelon', 'nfl', 'nba', 'mlb', 'nhl', 'taylor swift', 'swiftie', 'nike', 'adidas', 'chanel',
  'louis vuitton', 'gucci', 'coca-cola', 'starbucks', 'stanley cup', 'cricut', 'etsy',
] as const

/** Returns the protected terms found in the text (word-ish boundaries, case-insensitive). */
export function findProtectedTerms(text: string): string[] {
  const hay = ` ${text.toLowerCase().replace(/[^a-z0-9é\s-]/g, ' ')} `
  return PROTECTED_TERMS.filter((t) => hay.includes(` ${t} `) || hay.includes(` ${t}s `))
}

export function trademarkWarnings(text: string): string[] {
  return findProtectedTerms(text).map(
    (t) => `"${t}" looks like a trademarked or copyrighted name. Products using it are likely to be removed by Etsy.`,
  )
}
