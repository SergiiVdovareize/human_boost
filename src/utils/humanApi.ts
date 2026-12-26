/**
 * Extracts the current Human.ua school ID from Performance resource entries.
 */
export function getSchoolIdFromPerformance(): string | null {
  try {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    for (let i = entries.length - 1; i >= 0; i--) {
      const match = entries[i].name.match(/api\.human\.ua\/v1\/(\d+)\//i)
      if (match?.[1]) return match[1]
    }
  } catch {
    // ignore
  }
  return null
}
