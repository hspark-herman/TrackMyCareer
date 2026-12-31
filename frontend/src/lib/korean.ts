/** Adds 와 or 과, which depends on how the last syllable ends. Both are given when that cannot be told, as for "Java". */
export function withAnd(text: string): string {
  const last = text.replace(/['"\s]+$/, '').slice(-1)
  const syllable = last.charCodeAt(0) - 0xac00
  if (!(syllable >= 0 && syllable < 11172)) return `${text}와(과)`
  return text + (syllable % 28 === 0 ? '와' : '과')
}
