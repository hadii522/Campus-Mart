export function isFastLahoreEmail(email) {
  const parts = String(email || '')
    .trim()
    .toLowerCase()
    .split('@')
  return (
    parts.length === 2 &&
    parts[0].length > 0 &&
    parts[1] === 'lhr.nu.edu.pk' &&
    !Array.from(parts[0]).some((character) => character.trim() === '')
  )
}
