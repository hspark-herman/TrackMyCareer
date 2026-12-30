import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function NoJobsYet({ description, className }: { description: string; className?: string }) {
  return (
    <section className={cn('flex flex-col items-center gap-2.5 border-t text-center', className)}>
      <h2 className="text-xl leading-[1.4] font-semibold tracking-[-0.02em]">아직 등록한 공고가 없습니다</h2>
      <p className="max-w-[400px] text-[15px] leading-[1.65] text-balance text-muted-foreground">{description}</p>
      <Button asChild size="lg" className="mt-3.5">
        <Link to="/jobs/new">첫 공고 추가</Link>
      </Button>
    </section>
  )
}
