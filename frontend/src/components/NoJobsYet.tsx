import { Link } from 'react-router'

import { Icon, PLUS_ICON } from '@/components/Icon'
import { Button } from '@/components/ui/button'

export function NoJobsYet({ description }: { description: string }) {
  return (
    <section className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-input px-6 py-18 text-center">
      <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-muted">
        <Icon
          path="M4 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13h20"
          className="size-5"
        />
      </span>
      <h2 className="text-lg font-semibold tracking-[-0.01em]">아직 등록한 공고가 없습니다</h2>
      <p className="max-w-[400px] leading-[1.6] text-balance text-muted-foreground">{description}</p>
      <Button asChild className="mt-4">
        <Link to="/jobs/new">
          <Icon path={PLUS_ICON} />첫 공고 추가
        </Link>
      </Button>
    </section>
  )
}
