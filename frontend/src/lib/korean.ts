/** Adds 와 or 과, as in "쿠버네티스와". */
export const withAnd = (text: string) => withParticle(text, '와', '과')

/** Adds 를 or 을, as in "공고를". */
export const withObject = (text: string) => withParticle(text, '를', '을')

/** The particle depends on how the last syllable ends. Both are given when that cannot be told, as for "Java". */
function withParticle(text: string, afterVowel: string, afterConsonant: string): string {
  const last = text.replace(/['"\s]+$/, '').slice(-1)
  const syllable = last.charCodeAt(0) - 0xac00
  if (!(syllable >= 0 && syllable < 11172)) return `${text}${afterVowel}(${afterConsonant})`
  return text + (syllable % 28 === 0 ? afterVowel : afterConsonant)
}
