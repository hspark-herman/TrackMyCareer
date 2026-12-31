import { useRef, useState, type ComponentProps } from 'react'
import { flushSync } from 'react-dom'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Toggle } from '@/components/ui/toggle'
import { cn } from '@/lib/utils'

import { Icon } from './Icon'
import { Markdown } from './Markdown'
import { applyFormat, type MarkdownFormat } from './markdownFormat'

const FORMATS: { format: MarkdownFormat; label: string; icon: string }[] = [
  { format: 'bold', label: '굵게', icon: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z' },
  { format: 'italic', label: '기울임', icon: 'M14 5h-4M14 19h-4M14 5l-4 14' },
  { format: 'heading', label: '제목', icon: 'M6 5v14M18 5v14M6 12h12' },
  { format: 'list', label: '글머리 목록', icon: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01' },
  {
    format: 'numbers',
    label: '번호 목록',
    icon: 'M10 6h10M10 12h10M10 18h10M4 4.5l1.5-.5v5M3.8 15c1.5-1.2 2.7 0 1.7 1.5L3.8 19h2.4',
  },
  {
    format: 'link',
    label: '링크',
    icon: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  },
]

interface MarkdownEditorProps extends Omit<ComponentProps<typeof Textarea>, 'value' | 'onChange' | 'ref'> {
  value: string
  onValueChange: (value: string) => void
}

export function MarkdownEditor({ value, onValueChange, className, ...props }: MarkdownEditorProps) {
  const [isPreview, setIsPreview] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)

  function format(name: MarkdownFormat) {
    const element = area.current
    if (!element) return
    const next = applyFormat({ text: value, start: element.selectionStart, end: element.selectionEnd }, name)
    // The new text has to be in the box before a part of it can be selected.
    flushSync(() => onValueChange(next.text))
    element.focus()
    element.setSelectionRange(next.start, next.end)
  }

  return (
    <div className="overflow-hidden rounded-md border border-input shadow-xs has-aria-invalid:border-destructive has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-1 has-[textarea:focus-visible]:ring-ring">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b bg-[#fafafa] px-1.5 py-1">
        <div role="toolbar" aria-label="서식" className="flex gap-0.5">
          {FORMATS.map(({ format: name, label, icon }) => (
            <Button
              key={name}
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              title={label}
              disabled={isPreview}
              onClick={() => format(name)}
              className="text-[#404040] hover:bg-[#ebebeb] focus-visible:ring-inset focus-visible:ring-offset-0 disabled:bg-transparent disabled:text-[#a3a3a3]"
            >
              <Icon path={icon} />
            </Button>
          ))}
        </div>
        <div role="group" aria-label="편집기 보기" className="flex gap-0.5 rounded-md bg-[#f0f0f0] p-0.5">
          <Toggle
            variant="segment"
            className="h-7 text-[13px]"
            pressed={!isPreview}
            onPressedChange={() => setIsPreview(false)}
          >
            작성
          </Toggle>
          <Toggle
            variant="segment"
            className="h-7 text-[13px]"
            pressed={isPreview}
            onPressedChange={() => setIsPreview(true)}
          >
            미리보기
          </Toggle>
        </div>
      </div>
      {isPreview ? (
        <div className="min-h-[200px] px-4 py-3">
          {value.trim() ? (
            <Markdown text={value} className="max-w-none" />
          ) : (
            <p className="text-muted-foreground">미리 볼 내용이 없습니다.</p>
          )}
        </div>
      ) : (
        <Textarea
          ref={area}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className={cn('block rounded-none border-0 shadow-none focus-visible:ring-0', className)}
          {...props}
        />
      )}
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 border-t bg-[#fafafa] px-3 py-1.5 text-xs leading-5 text-muted-foreground">
        <span>Markdown 지원 · **굵게** · ## 제목 · - 목록</span>
        <span role="status" className="tabular-nums">
          {value.length.toLocaleString('en-US')}자
        </span>
      </div>
    </div>
  )
}
