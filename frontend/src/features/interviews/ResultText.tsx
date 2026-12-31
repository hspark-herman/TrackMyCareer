import { cn } from '@/lib/utils'

import { RESULT_LABELS, WAITING_LABEL } from './labels'
import type { InterviewResult } from './types'

export function ResultText({ result }: { result: InterviewResult | null }) {
  const color = result === 'PASSED' ? 'text-[#006045]' : result === 'FAILED' ? 'text-[#9f0712]' : 'text-[#7b3306]'
  return <span className={cn('font-medium', color)}>{result ? RESULT_LABELS[result] : WAITING_LABEL}</span>
}
