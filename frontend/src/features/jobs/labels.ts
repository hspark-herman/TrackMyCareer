import type { ApplicationStatus, WorkType } from './types'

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

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  REMOTE: '원격',
  HYBRID: '하이브리드',
  ON_SITE: '사무실 출근',
}
