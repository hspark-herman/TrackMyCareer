import type { InterviewFormValues } from './interviewFormValues'
import type { InterviewFormat, InterviewResult, InterviewType } from './types'

/** The fields of the interview form, in its order. */
export const FIELD_LABELS: Partial<Record<keyof InterviewFormValues, string>> = {
  result: '면접 결과',
  resultDate: '결과 받은 날',
  review: '면접 후기',
  jobId: '공고',
  type: '유형',
  title: '제목',
  stage: '단계',
  date: '날짜',
  time: '시작 시간',
  durationMinutes: '소요 시간',
  timeZone: '시간대',
  format: '진행 방식',
  place: '장소',
  interviewers: '면접관',
  prepNote: '준비 메모',
}

export const TYPE_LABELS: Record<InterviewType, string> = {
  RECRUITER_CALL: '채용 담당자 통화',
  TECHNICAL: '기술',
  SYSTEM_DESIGN: '시스템 설계',
  PORTFOLIO: '포트폴리오',
  HIRING_MANAGER: '실무 책임자',
  ON_SITE_FINAL: '현장·최종',
}

export const RESULT_LABELS: Record<InterviewResult, string> = { PASSED: '통과', FAILED: '탈락' }

/** Shown for a past interview without a result. */
export const WAITING_LABEL = '결과 대기'

/** The choices for what an interviewer does. It is saved as text, so any other value stays valid. */
export const ROLES = ['채용 담당', '인사 담당', '개발 리드', '팀장', '동료 개발자', '임원']

export const FORMATS: Record<InterviewFormat, { label: string; icon: string; placeLabel: string; placeholder: string }> = {
  VIDEO: {
    label: '화상',
    icon: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
    placeLabel: '회의 링크',
    placeholder: 'https://meet.google.com/…',
  },
  PHONE: {
    label: '전화',
    icon: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1',
    placeLabel: '전화번호',
    placeholder: '걸려 올 번호 또는 걸 번호',
  },
  ON_SITE: {
    label: '현장 방문',
    icon: 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
    placeLabel: '주소',
    placeholder: '건물 이름과 층까지',
  },
}

/** The minutes an interview can take, as the values of a select. */
export const DURATIONS = ['20', '30', '45', '60', '90', '120']
