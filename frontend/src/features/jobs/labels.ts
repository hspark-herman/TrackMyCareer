import type { ApplicationStatus, WorkType } from './types'

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  SAVED: '저장',
  APPLIED: '지원 완료',
  INTERVIEWING: '면접 진행',
  OFFER: '오퍼',
  REJECTED: '불합격',
  WITHDRAWN: '지원 취소',
}

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  REMOTE: '원격',
  HYBRID: '하이브리드',
  ON_SITE: '사무실 출근',
}
