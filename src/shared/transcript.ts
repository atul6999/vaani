export function combineTranscriptSegments(segments: string[], trailingSegment = ''): string {
  const normalizedSegments = segments
    .map((segment) => segment.trim())
    .filter(Boolean)

  const trailingText = trailingSegment.trim()
  if (trailingText && normalizedSegments.at(-1) !== trailingText) {
    normalizedSegments.push(trailingText)
  }

  return normalizedSegments
    .join(' ')
}

export function hasUsableTranscript(text: string): boolean {
  return text.trim().length > 0
}
