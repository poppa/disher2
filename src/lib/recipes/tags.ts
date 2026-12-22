export type RecipeTag = { key: string; name: string }

export const maxRecipeTagLength = 120
const maxTagSuggestions = 5
const minPrefixLength = 2
const minTypoLength = 3
const twiceEditableLength = 8
const shortTagMaxEdits = 1
const longTagMaxEdits = 2

export function recipeTagName(value: string) {
  return value
    .replaceAll('\0', '')
    .trim()
    .replace(/\s+/gu, ' ')
    .normalize('NFC')
}

export function recipeTagKey(value: string) {
  // Strip accents from cased letters while preserving marks such as other scripts' vowel signs.
  const unaccented = recipeTagName(value)
    .normalize('NFD')
    .replace(
      /(\p{Cased_Letter})(\p{M}+)/gu,
      (_, letter: string, marks: string) =>
        letter + marks.replace(/\p{Diacritic}/gu, ''),
    )
  // Lowercase before expanding case pairs such as ẞ/ß and ς/σ.
  return unaccented.toLowerCase().toUpperCase().toLowerCase().normalize('NFC')
}

export function recipeTags(names: string[]): RecipeTag[] {
  const tags = new Map<string, RecipeTag>()
  for (const value of names) {
    const name = recipeTagName(value)
    const key = recipeTagKey(name)
    if (key && !tags.has(key)) tags.set(key, { key, name })
  }
  return [...tags.values()]
}

function spellingDistance(query: string, key: string) {
  const distances = Array.from({ length: query.length + 1 }, (_, row) => [row])
  distances[0] = Array.from({ length: key.length + 1 }, (_, column) => column)
  for (let row = 1; row <= query.length; row++) {
    for (let column = 1; column <= key.length; column++) {
      const differentLetter = query[row - 1] === key[column - 1] ? 0 : 1
      let distance = Math.min(
        distances[row - 1][column] + 1,
        distances[row][column - 1] + 1,
        distances[row - 1][column - 1] + differentLetter,
      )
      if (
        row > 1 &&
        column > 1 &&
        query[row - 1] === key[column - 2] &&
        query[row - 2] === key[column - 1]
      ) {
        distance = Math.min(distance, distances[row - 2][column - 2] + 1)
      }
      distances[row][column] = distance
    }
  }
  return distances[query.length][key.length]
}

function suggestionRank(query: string, key: string) {
  if (key === query) return 0
  if (query.length >= minPrefixLength && key.startsWith(query)) return 1
  const length = Math.min(query.length, key.length)
  if (length < minTypoLength) return Infinity
  const maxEdits =
    length >= twiceEditableLength ? longTagMaxEdits : shortTagMaxEdits
  if (Math.abs(query.length - key.length) > maxEdits) return Infinity
  const distance = spellingDistance(query, key)
  return distance <= maxEdits ? distance + 1 : Infinity
}

export function suggestRecipeTags(input: string, tags: RecipeTag[]) {
  const query = recipeTagKey(input)
  if (!query) return []
  return tags
    .map((tag) => ({ tag, rank: suggestionRank(query, tag.key) }))
    .filter(({ rank }) => Number.isFinite(rank))
    .sort((a, b) => a.rank - b.rank || a.tag.name.localeCompare(b.tag.name))
    .slice(0, maxTagSuggestions)
    .map(({ tag }) => tag)
}
