import type { Job } from './types'

export const SALARY_CURRENCIES = ['KRW', 'USD', 'EUR', 'JPY'] as const

export type SalaryCurrency = (typeof SALARY_CURRENCIES)[number]

const SIGNS = { USD: '$', EUR: '€', JPY: '¥' }

/** 5,500만~6,500만 원, $100,000 이상, or the text from before salaries were amounts. Null when nothing is known. */
export function formatSalary({
  salaryCurrency,
  salaryMin,
  salaryMax,
  salaryRange,
}: Pick<Job, 'salaryCurrency' | 'salaryMin' | 'salaryMax' | 'salaryRange'>): string | null {
  const amounts = [salaryMin, salaryMax].filter((amount) => amount !== null)
  if (!salaryCurrency || amounts.length === 0) return salaryRange

  const { write, unit } = amountFormat(salaryCurrency, amounts)
  const range = salaryMin === salaryMax ? write(amounts[0]) : amounts.map(write).join('~')
  const bound = salaryMax === null ? ' 이상' : salaryMin === null ? ' 이하' : ''
  return range + unit + bound
}

function amountFormat(currency: SalaryCurrency, amounts: number[]) {
  if (currency !== 'KRW') {
    return { write: (amount: number) => SIGNS[currency] + withCommas(amount), unit: '' }
  }
  if (amounts.every((amount) => amount % 10_000 === 0)) {
    return { write: (amount: number) => `${withCommas(amount / 10_000)}만`, unit: ' 원' }
  }
  return { write: withCommas, unit: '원' }
}

export function withCommas(amount: number): string {
  return amount.toLocaleString('en-US')
}
