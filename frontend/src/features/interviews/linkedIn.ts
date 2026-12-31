/** The name of an interviewer from what was typed. For a LinkedIn profile, only the address itself is read. */
export function toInterviewerName(text: string): string {
  const slug = text.match(/linkedin\.com\/in\/([^/?#\s]+)/i)?.[1]
  if (!slug) return text.trim()
  const address = decode(slug)
  // Addresses often end with letters and digits that are not part of the name.
  const name = address
    .split('-')
    .filter((part) => part && !/\d/.test(part))
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ')
  return name || address
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}
