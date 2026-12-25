/** Fisher–Yates: every item can appear, without duplicates or mutating the catalog. */
export function randomSelection<T>(items: readonly T[], limit: number, random = Math.random): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const current = shuffled[index];
    const replacement = shuffled[other];
    if (current === undefined || replacement === undefined) continue;
    shuffled[index] = replacement;
    shuffled[other] = current;
  }
  return shuffled.slice(0, Math.max(0, limit));
}