import type { JobFormValues } from './jobFormValues'
import type { SalaryCurrency } from './salary'
import type { ApplicationStatus, WorkType } from './types'

/** The fields of the job form, in its order. */
export const FIELD_LABELS: Partial<Record<keyof JobFormValues, string>> = {
  jobTitle: '공고 제목',
  companyId: '회사',
  team: '담당 업무',
  jobUrl: '공고 URL',
  appliedStatus: '상태',
  appliedDate: '지원일',
  deadline: '마감일',
  source: '출처',
  salaryCurrency: '통화 단위',
  salaryMin: '연봉 최소',
  salaryMax: '연봉 최대',
  location: '근무지',
  workType: '근무 형태',
  resumeVersion: '이력서 버전',
  jobDescription: '공고 내용',
  coverLetter: '자기소개서',
}

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  SAVED: '저장',
  APPLIED: '지원 완료',
  INTERVIEWING: '면접 진행',
  OFFER: '오퍼',
  REJECTED: '불합격',
  WITHDRAWN: '지원 취소',
}

/** The label with its particle, as in "상태를 지원 완료로 바꿨습니다". */
export const STATUS_TARGETS: Record<ApplicationStatus, string> = {
  SAVED: '저장으로',
  APPLIED: '지원 완료로',
  INTERVIEWING: '면접 진행으로',
  OFFER: '오퍼로',
  REJECTED: '불합격으로',
  WITHDRAWN: '지원 취소로',
}

/** The choices for where a job was found. It is saved as text, so any other value stays valid. */
export const SOURCES = ['LinkedIn', 'Indeed', '원티드', '사람인', '회사 홈페이지', '지인 추천', '기타']

export const CURRENCY_LABELS: Record<SalaryCurrency, string> = {
  KRW: '원 (₩)',
  USD: '달러 ($)',
  EUR: '유로 (€)',
  JPY: '엔 (¥)',
}

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  REMOTE: '원격',
  HYBRID: '하이브리드',
  ON_SITE: '사무실 출근',
}
