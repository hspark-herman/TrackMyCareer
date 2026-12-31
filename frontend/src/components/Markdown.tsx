import ReactMarkdown, { type Components } from 'react-markdown'
import remarkBreaks from 'remark-breaks'

import { cn } from '@/lib/utils'

const Heading: Components['h3'] = ({ children }) => <h3 className="mt-1.5 font-semibold first:mt-0">{children}</h3>

/** Headings in the text come below those of the page, whatever their level. */
const COMPONENTS: Components = {
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  h5: Heading,
  h6: Heading,
  p: ({ children }) => <p>{children}</p>,
  ul: ({ children }) => <ul className="list-disc pl-5">{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="list-decimal pl-5">
      {children}
    </ol>
  ),
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="break-all underline underline-offset-4">
      {children}
    </a>
  ),
  blockquote: ({ children }) => <blockquote className="border-l-2 pl-3 text-muted-foreground">{children}</blockquote>,
  pre: ({ children }) => <pre className="font-sans whitespace-pre-wrap">{children}</pre>,
  code: ({ children }) => <code className="font-sans">{children}</code>,
}

/** Shows Markdown. Line breaks stay, so that text pasted from a page keeps its lines. HTML is shown as text. */
export function Markdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('flex max-w-[62ch] flex-col gap-3 leading-[1.7] wrap-anywhere', className)}>
      <ReactMarkdown remarkPlugins={[remarkBreaks]} components={COMPONENTS}>
        {text}
      </ReactMarkdown>
    </div>
  )
}
