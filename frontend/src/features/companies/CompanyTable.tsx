import type { ComponentProps } from 'react'
import { Link } from 'react-router'

import { JobAvatar } from '@/components/JobAvatar'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHead } from '@/components/ui/table'
import { cn } from '@/lib/utils'

import { Due, type CompanyListProps } from './CompanyCards'
import { CompanyMenu } from './CompanyMenu'
import { formatActivity, formatCompanySalary, twoDigits } from './figures'
import { ActiveBadge, JobProgress } from './JobProgress'

const CELL = 'p-3'

export function CompanyTable({ shown, ...props }: CompanyListProps) {
  return (
    <section aria-label="회사 목록" className="min-w-0 overflow-hidden rounded-lg border shadow-xs">
      <Table aria-label="회사 목록" className="min-w-[1040px]">
        <TableHeader className="bg-[#fafafa]">
          <TableRow>
            <Head className="w-[20%] pl-6">회사</Head>
            <Head className="w-[17%]">연봉</Head>
            <Head className="w-[7%]">공고</Head>
            <Head className="w-[11%]">진행 중</Head>
            <Head className="w-[26%]">진행 상황</Head>
            <Head className="w-[8%]">최근 활동</Head>
            <Head className="w-[7%]">마감</Head>
            <Head className="relative w-[4%] pr-4">
              <span className="sr-only">메뉴</span>
            </Head>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((company) => (
            <TableRow key={company.id}>
              <TableRowHead className={cn(CELL, 'pl-6')}>
                <div className="flex items-center gap-3">
                  <JobAvatar id={company.id} title={company.companyName} />
                  <div className="flex min-w-0 flex-col items-start leading-5 wrap-anywhere">
                    <Link to={`/companies/${company.id}`} className="hover:underline">
                      {company.companyName}
                    </Link>
                    <span className="text-[13px] font-normal text-muted-foreground">{company.industry}</span>
                  </div>
                </div>
              </TableRowHead>
              <TableCell className={cn(CELL, 'tabular-nums')}>{formatCompanySalary(company) ?? '–'}</TableCell>
              <TableCell className={CELL}>
                <Link to={`/companies/${company.id}`} className="font-medium tabular-nums hover:underline">
                  {twoDigits(company.jobCount)}
                </Link>
              </TableCell>
              <TableCell className={CELL}>
                <ActiveBadge company={company} />
              </TableCell>
              <TableCell className={CELL}>
                <div className="flex flex-col gap-1.5">
                  <JobProgress company={company} />
                </div>
              </TableCell>
              <TableCell className={cn(CELL, 'whitespace-nowrap text-muted-foreground')}>
                {formatActivity(company.lastActivityAt)}
              </TableCell>
              <TableCell className={cn(CELL, 'whitespace-nowrap')}>
                <Due company={company} />
              </TableCell>
              <TableCell className={cn(CELL, 'pr-4')}>
                <CompanyMenu company={company} {...props} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

function Head({ className, ...props }: ComponentProps<typeof TableHead>) {
  return <TableHead className={cn('px-3 py-2.5 text-sm font-medium', className)} {...props} />
}
