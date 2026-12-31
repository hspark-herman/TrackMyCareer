export type MarkdownFormat = 'bold' | 'italic' | 'heading' | 'list' | 'numbers' | 'link'

interface Selection {
  text: string
  start: number
  end: number
}

/** Put around the selected text. */
const WRAPS: Partial<Record<MarkdownFormat, [string, string]>> = {
  bold: ['**', '**'],
  italic: ['*', '*'],
  link: ['[', '](https://)'],
}

/** Put before every selected line. */
const LINE_PREFIXES: Partial<Record<MarkdownFormat, (index: number) => string>> = {
  heading: () => '## ',
  list: () => '- ',
  numbers: (index) => `${index + 1}. `,
}

/** Adds a format to the selection, and keeps the same words selected. */
export function applyFormat({ text, start, end }: Selection, format: MarkdownFormat): Selection {
  const wrap = WRAPS[format]
  if (wrap) {
    const [before, after] = wrap
    return {
      text: text.slice(0, start) + before + text.slice(start, end) + after + text.slice(end),
      start: start + before.length,
      end: end + before.length,
    }
  }

  const prefix = LINE_PREFIXES[format]!
  const lineStart = start === 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1
  const lines = text
    .slice(lineStart, end)
    .split('\n')
    .map((line, index) => prefix(index) + line)
    .join('\n')
  const newEnd = lineStart + lines.length
  return {
    text: text.slice(0, lineStart) + lines + text.slice(end),
    start: start === end ? newEnd : lineStart,
    end: newEnd,
  }
}
