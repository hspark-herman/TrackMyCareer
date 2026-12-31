-- Dummy data for development, applied only with the dev profile.
-- Flyway runs this file again whenever it changes, so a job is skipped when its company already has one with the same
-- title. Interviews and notes are added only to jobs inserted in the same run. Existing rows are never changed.
-- Dates are relative to the day this file runs.

-- Older than their jobs, so that the last activity of a company comes from its jobs, interviews, and notes.
INSERT INTO company (company_name, about, created_at, updated_at)
SELECT d.company_name, d.about, now() - INTERVAL '45 days', now() - INTERVAL '45 days'
FROM (VALUES
    ('한빛소프트랩 (더미)', '중소기업용 협업 도구를 만드는 SaaS 회사입니다.'),
    ('모아페이먼츠 (더미)', '온라인 상점에 간편결제와 정산 서비스를 제공합니다.'),
    ('누리커머스 (더미)', '생활용품을 판매하는 온라인 쇼핑몰을 운영합니다.'),
    ('다온헬스케어 (더미)', '병원 예약과 건강 기록 관리 앱을 개발합니다.'),
    ('라온게임즈 (더미)', '모바일 멀티플레이 게임을 개발하고 운영합니다.'),
    ('바름에듀 (더미)', '중고등학생을 위한 온라인 학습 플랫폼입니다.'),
    ('새봄모빌리티 (더미)', '전기차 충전소 검색과 예약 서비스를 운영합니다.'),
    ('아라클라우드 (더미)', NULL)
) AS d (company_name, about)
ON CONFLICT (company_name) DO NOTHING;

WITH job_data (
    company_name, job_title, job_description, job_url, applied_status, applied_days_ago, deadline_in_days,
    cover_letter, resume_version, source, location, work_type, salary_min, salary_max, created_days_ago
) AS (
    VALUES
    -- Saved: due within 7 days
    ('한빛소프트랩 (더미)', '백엔드 개발자', E'주요 업무\n- Spring Boot 기반 API 개발\n- PostgreSQL 데이터 모델링\n\n자격 요건\n- Java 개발 경력 3년 이상', 'https://example.com/dummy/1', 'SAVED', NULL, 0, NULL, NULL, 'LinkedIn', '서울 강남구', 'HYBRID', 50000000, 65000000, 6),
    ('모아페이먼츠 (더미)', '정산 시스템 개발자', E'주요 업무\n- 가맹점 정산 배치 개발\n- 정산 데이터 검증 자동화', 'https://example.com/dummy/2', 'SAVED', NULL, 1, NULL, NULL, '회사 홈페이지', '경기 성남시', 'ON_SITE', 60000000, 75000000, 5),
    ('누리커머스 (더미)', '프론트엔드 개발자', E'주요 업무\n- React, TypeScript 기반 쇼핑몰 화면 개발\n- 웹 성능과 접근성 개선', 'https://example.com/dummy/3', 'SAVED', NULL, 3, '사용자가 헤매지 않는 화면을 만드는 데 관심이 많아 지원합니다.', '프론트엔드 v2', '원티드', '서울 송파구', 'HYBRID', 45000000, 60000000, 4),
    ('다온헬스케어 (더미)', '풀스택 개발자', 'React와 Spring Boot로 병원 관리자 화면을 개발합니다.', 'https://example.com/dummy/4', 'SAVED', NULL, 5, NULL, NULL, '사람인', '서울 서초구', 'REMOTE', NULL, NULL, 3),
    ('새봄모빌리티 (더미)', '서버 개발자', '충전소 예약 API와 외부 충전 사업자 연동을 담당합니다.', 'https://example.com/dummy/5', 'SAVED', NULL, 7, NULL, NULL, 'LinkedIn', '서울 성동구', 'HYBRID', 55000000, 70000000, 2),
    -- Saved: due later, or with no deadline
    ('바름에듀 (더미)', '웹 개발자', '학습 콘텐츠 관리 도구를 개발합니다.', 'https://example.com/dummy/6', 'SAVED', NULL, 8, NULL, NULL, '잡코리아', '서울 마포구', 'ON_SITE', 40000000, 50000000, 2),
    ('아라클라우드 (더미)', '플랫폼 엔지니어', E'주요 업무\n- Kubernetes 클러스터 운영\n- 사내 배포 플랫폼 개발', 'https://example.com/dummy/7', 'SAVED', NULL, 20, NULL, NULL, '원티드', '원격', 'REMOTE', 70000000, 90000000, 1),
    ('라온게임즈 (더미)', '게임 플랫폼 개발자', '계정, 결제, 알림 등 게임 공통 서비스를 개발합니다.', NULL, 'SAVED', NULL, NULL, NULL, NULL, '지인 추천', '서울 구로구', 'ON_SITE', NULL, NULL, 1),
    -- Saved: expired
    ('한빛소프트랩 (더미)', '데브옵스 엔지니어', E'주요 업무\n- CI/CD 파이프라인 운영\n- 모니터링 체계 구축', 'https://example.com/dummy/9', 'SAVED', NULL, -2, NULL, NULL, 'LinkedIn', '원격', 'REMOTE', NULL, NULL, 14),
    ('누리커머스 (더미)', '검색 엔진 개발자', '상품 검색 품질과 색인 속도를 개선합니다.', 'https://example.com/dummy/10', 'SAVED', NULL, -10, NULL, NULL, '원티드', '서울 송파구', 'HYBRID', 60000000, 80000000, 25),
    -- Applied. The first one shares its URL with a saved job above.
    ('한빛소프트랩 (더미)', '백엔드 개발자 (추천 채용)', '백엔드 개발자 공고에 지인 추천으로 지원한 건입니다.', 'https://example.com/dummy/1', 'APPLIED', 2, 10, '협업 도구를 매일 쓰는 사용자로서 제품을 더 좋게 만들고 싶습니다.', '백엔드 v3', '지인 추천', '서울 강남구', 'HYBRID', 50000000, 65000000, 3),
    ('다온헬스케어 (더미)', '안드로이드 개발자', 'Kotlin으로 건강 기록 앱을 개발합니다.', 'https://example.com/dummy/12', 'APPLIED', 4, 4, NULL, '모바일 v1', '사람인', '서울 서초구', 'HYBRID', 50000000, 60000000, 8),
    ('새봄모빌리티 (더미)', '데이터 분석가', '충전소 이용 데이터를 분석해 신규 입지를 제안합니다.', 'https://example.com/dummy/13', 'APPLIED', 6, -1, NULL, '데이터 v1', 'LinkedIn', '서울 성동구', 'ON_SITE', NULL, NULL, 10),
    ('바름에듀 (더미)', '백엔드 개발자', '실시간 강의와 과제 제출 API를 개발합니다.', 'https://example.com/dummy/14', 'APPLIED', 9, NULL, '배움의 기회를 넓히는 서비스에 기여하고 싶습니다.', '백엔드 v3', '잡코리아', '서울 마포구', 'HYBRID', 45000000, 55000000, 12),
    ('아라클라우드 (더미)', '사이트 신뢰성 엔지니어', '서비스 가용성 지표를 관리하고 장애 대응을 자동화합니다.', 'https://example.com/dummy/15', 'APPLIED', 12, NULL, NULL, '백엔드 v2', '원티드', '원격', 'REMOTE', 70000000, 85000000, 15),
    ('모아페이먼츠 (더미)', '프론트엔드 개발자', '가맹점 관리자 화면과 결제창을 개발합니다.', 'https://example.com/dummy/16', 'APPLIED', 15, NULL, NULL, '프론트엔드 v2', '회사 홈페이지', '경기 성남시', 'HYBRID', NULL, NULL, 18),
    -- Interviewing
    ('모아페이먼츠 (더미)', '결제 서버 개발자', E'주요 업무\n- 대용량 결제 트랜잭션 처리\n- 결제사 연동 모듈 개발\n\n우대 사항\n- 금융 서비스 개발 경험', 'https://example.com/dummy/17', 'INTERVIEWING', 18, NULL, '안정적인 서버를 만드는 데 관심이 많습니다. 장애를 줄인 경험을 결제 서비스에서 살리고 싶습니다.', '백엔드 v3', '지인 추천', '경기 성남시', 'ON_SITE', 60000000, 80000000, 22),
    ('누리커머스 (더미)', '주문 시스템 개발자', '주문과 재고 처리 API를 개발합니다.', 'https://example.com/dummy/18', 'INTERVIEWING', 14, NULL, NULL, '백엔드 v3', 'LinkedIn', '서울 송파구', 'HYBRID', 55000000, 70000000, 17),
    ('라온게임즈 (더미)', '게임 서버 개발자', '실시간 멀티플레이 서버를 개발합니다.', 'https://example.com/dummy/19', 'INTERVIEWING', 20, NULL, NULL, '백엔드 v2', '회사 홈페이지', '서울 구로구', 'ON_SITE', 55000000, NULL, 24),
    ('아라클라우드 (더미)', '클라우드 백엔드 개발자', '클라우드 자원 관리 API를 개발합니다.', 'https://example.com/dummy/20', 'INTERVIEWING', 10, NULL, '클라우드 비용을 줄인 경험을 바탕으로 지원합니다.', '백엔드 v3', '원티드', '원격', 'REMOTE', 70000000, 90000000, 13),
    -- Offer
    ('다온헬스케어 (더미)', '백엔드 개발자', '병원 예약 시스템을 개발합니다.', 'https://example.com/dummy/21', 'OFFER', 35, NULL, '병원 예약의 불편을 직접 겪으며 해결하고 싶다고 생각했습니다.', '백엔드 v2', 'LinkedIn', '서울 서초구', 'HYBRID', 65000000, 65000000, 40),
    ('새봄모빌리티 (더미)', '데이터 엔지니어', '충전 이력 데이터 파이프라인을 설계하고 운영합니다.', 'https://example.com/dummy/22', 'OFFER', 30, NULL, NULL, '데이터 v1', '지인 추천', '서울 성동구', 'REMOTE', 62000000, 62000000, 33),
    -- Rejected
    ('라온게임즈 (더미)', '클라이언트 개발자', 'Unity로 모바일 게임 화면을 개발합니다.', 'https://example.com/dummy/23', 'REJECTED', 28, NULL, NULL, '모바일 v1', '잡코리아', '서울 구로구', 'ON_SITE', NULL, NULL, 31),
    ('바름에듀 (더미)', '머신러닝 엔지니어', '학습 수준에 맞는 문제 추천 모델을 개발합니다.', 'https://example.com/dummy/24', 'REJECTED', 25, NULL, NULL, '데이터 v1', '사람인', '서울 마포구', 'HYBRID', 60000000, 75000000, 27),
    -- Withdrawn
    ('한빛소프트랩 (더미)', 'QA 엔지니어', '테스트 자동화 환경을 구축합니다.', 'https://example.com/dummy/25', 'WITHDRAWN', 21, NULL, NULL, '백엔드 v2', '사람인', '서울 강남구', 'ON_SITE', NULL, NULL, 26)
),
new_jobs AS (
    INSERT INTO jobs (
        company_id, job_title, job_description, job_url, applied_status, applied_date, first_response_date, deadline, cover_letter,
        resume_version, source, location, work_type, salary_currency, salary_min, salary_max,
        created_at, updated_at
    )
    SELECT c.id, d.job_title, d.job_description, d.job_url, d.applied_status, CURRENT_DATE - d.applied_days_ago,
           -- The companies took 3 to 6 days to answer.
           CASE WHEN d.applied_status IN ('INTERVIEWING', 'OFFER', 'REJECTED')
               THEN CURRENT_DATE - d.applied_days_ago + 3 + length(d.job_title) % 4 END,
           CURRENT_DATE + d.deadline_in_days + TIME '23:59', d.cover_letter, d.resume_version, d.source, d.location, d.work_type,
           CASE WHEN d.salary_min IS NOT NULL THEN 'KRW' END, d.salary_min, d.salary_max, now() - make_interval(days => d.created_days_ago),
           now() - make_interval(days => d.created_days_ago)
    FROM job_data d
    JOIN company c ON c.company_name = d.company_name
    WHERE NOT EXISTS (SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.job_title = d.job_title)
    RETURNING id, company_id, job_title
),
new_interviews AS (
    INSERT INTO interviews (job_id, interview_at, title, type, stage, stage_total, duration_minutes, format, place,
        prep_note, review, result, result_date, created_at, updated_at)
    SELECT j.id, CURRENT_DATE + d.in_days + d.at::time, d.title, d.type, d.stage, 4, d.minutes, d.format, d.place,
        d.prep_note, d.review, d.result, CURRENT_DATE + d.result_in_days,
        now() - make_interval(days => greatest(3, 5 - d.in_days)), now() - make_interval(days => greatest(1, -d.in_days))
    FROM (VALUES
        ('모아페이먼츠 (더미)', '결제 서버 개발자', -8, '10:00', '전화 면접', 'RECRUITER_CALL', 1, 30, 'PHONE', NULL, '지원 동기 1분으로 정리하기', '인사 담당자와 30분 통화. 경력과 이직 사유를 이야기함.', 'PASSED', -6),
        ('모아페이먼츠 (더미)', '결제 서버 개발자', -2, '14:00', '기술 면접', 'TECHNICAL', 2, 60, 'VIDEO', 'https://meet.example.com/dummy-1', NULL, '트랜잭션과 중복 결제 방지를 주로 질문받음.', NULL, NULL),
        ('모아페이먼츠 (더미)', '결제 서버 개발자', 4, '16:00', '임원 면접', 'ON_SITE_FINAL', 4, 60, 'ON_SITE', '서울 강남구 (더미) 7층', NULL, NULL, NULL, NULL),
        ('누리커머스 (더미)', '주문 시스템 개발자', 0, '23:30', '기술 면접', 'TECHNICAL', 2, 30, 'VIDEO', 'https://meet.example.com/dummy-2', '재고 동시성 문제를 다룰 예정.', NULL, NULL, NULL),
        ('라온게임즈 (더미)', '게임 서버 개발자', -5, '13:00', '코딩 테스트', 'TECHNICAL', 1, 120, 'VIDEO', NULL, NULL, NULL, 'PASSED', -3),
        ('라온게임즈 (더미)', '게임 서버 개발자', 6, '11:00', '실무 면접', 'HIRING_MANAGER', 2, 60, 'VIDEO', NULL, NULL, NULL, NULL, NULL),
        ('아라클라우드 (더미)', '클라우드 백엔드 개발자', 2, '15:30', '화상 면접 - 시스템 설계', 'SYSTEM_DESIGN', 2, 90, 'VIDEO', 'https://meet.example.com/dummy-3', NULL, NULL, NULL, NULL),
        ('다온헬스케어 (더미)', '백엔드 개발자', -24, '10:30', '기술 면접', 'TECHNICAL', 2, 60, 'VIDEO', NULL, NULL, NULL, 'PASSED', -21),
        ('다온헬스케어 (더미)', '백엔드 개발자', -15, '17:00', '임원 면접', 'ON_SITE_FINAL', 4, 45, 'ON_SITE', NULL, NULL, NULL, 'PASSED', -10),
        ('새봄모빌리티 (더미)', '데이터 엔지니어', -18, '14:00', '기술 면접', 'TECHNICAL', 2, 60, 'VIDEO', NULL, NULL, NULL, 'PASSED', -14),
        ('바름에듀 (더미)', '머신러닝 엔지니어', -16, '11:00', '기술 면접', 'TECHNICAL', 1, 60, 'VIDEO', NULL, NULL, NULL, 'FAILED', -12)
    ) AS d (company_name, job_title, in_days, at, title, type, stage, minutes, format, place, prep_note, review, result, result_in_days)
    JOIN company c ON c.company_name = d.company_name
    JOIN new_jobs j ON j.company_id = c.id AND j.job_title = d.job_title
    RETURNING id, job_id, title
),
new_interviewers AS (
    INSERT INTO interviewers (interview_id, name, role)
    SELECT i.id, d.name, d.role
    FROM (VALUES
        ('모아페이먼츠 (더미)', '전화 면접', '윤가영', '인사 담당'),
        ('모아페이먼츠 (더미)', '임원 면접', '박도현', '임원'),
        ('누리커머스 (더미)', '기술 면접', '김서연', '개발 리드'),
        ('누리커머스 (더미)', '기술 면접', '장하늘', NULL),
        ('아라클라우드 (더미)', '화상 면접 - 시스템 설계', '이준호', '팀장')
    ) AS d (company_name, title, name, role)
    JOIN company c ON c.company_name = d.company_name
    JOIN new_jobs j ON j.company_id = c.id
    JOIN new_interviews i ON i.job_id = j.id AND i.title = d.title
)
INSERT INTO notes (job_id, note, created_at, updated_at)
SELECT j.id, d.note, now() - make_interval(days => d.days_ago), now() - make_interval(days => d.days_ago)
FROM (VALUES
    ('한빛소프트랩 (더미)', '백엔드 개발자', '오늘 안에 이력서를 마무리하고 지원하기', 1),
    ('모아페이먼츠 (더미)', '정산 시스템 개발자', '배치 처리 경험을 자기소개서에 강조하기', 3),
    ('누리커머스 (더미)', '프론트엔드 개발자', '포트폴리오에 접근성 개선 사례 추가하기', 2),
    ('새봄모빌리티 (더미)', '서버 개발자', '재택근무가 주 며칠인지 확인하기', 1),
    ('한빛소프트랩 (더미)', '백엔드 개발자 (추천 채용)', '추천해 준 지인에게 진행 상황 공유하기', 2),
    ('바름에듀 (더미)', '백엔드 개발자', '서류 결과는 2주 안에 메일로 온다고 함', 8),
    -- Several notes on one job match a search for "면접".
    ('모아페이먼츠 (더미)', '결제 서버 개발자', '전화 면접은 30분 정도 걸렸고 경력 위주로 질문함', 8),
    ('모아페이먼츠 (더미)', '결제 서버 개발자', E'기술 면접에서 받은 질문\n- 트랜잭션 격리 수준\n- 중복 결제를 막는 방법', 2),
    ('모아페이먼츠 (더미)', '결제 서버 개발자', '임원 면접 전에 회사 최근 소식 찾아보기', 1),
    ('누리커머스 (더미)', '주문 시스템 개발자', '재고 동시성 문제 복습하기', 3),
    ('라온게임즈 (더미)', '게임 서버 개발자', '코딩 테스트는 3문제 중 2문제를 풀었음', 5),
    ('아라클라우드 (더미)', '클라우드 백엔드 개발자', '화상 면접 링크는 하루 전에 받기로 함', 1),
    ('다온헬스케어 (더미)', '백엔드 개발자', '연봉 6500만원 제안, 입사일 협의 필요', 5),
    ('새봄모빌리티 (더미)', '데이터 엔지니어', '다온헬스케어 조건과 비교해 보기', 4),
    ('라온게임즈 (더미)', '클라이언트 개발자', '서류 탈락. Unity 프로젝트 경험을 보강하기', 19),
    ('한빛소프트랩 (더미)', 'QA 엔지니어', '백엔드 직무에 집중하려고 지원 취소', 13)
) AS d (company_name, job_title, note, days_ago)
JOIN company c ON c.company_name = d.company_name
JOIN new_jobs j ON j.company_id = c.id AND j.job_title = d.job_title;


-- Drafts are what the job form holds. Fields that are left out are empty.
INSERT INTO drafts (kind, content, created_at, updated_at)
SELECT 'JOB', d.content || jsonb_build_object('companyId', coalesce(c.id::text, '')), now() - d.age, now() - d.age
FROM (VALUES
    ('라온게임즈 (더미)', '{"jobTitle": "서버 개발자 (더미 초안)", "source": "원티드", "salaryMin": "50,000,000"}'::jsonb, INTERVAL '20 minutes'),
    ('다온헬스케어 (더미)', '{"jobTitle": "", "jobUrl": "https://example.com/dummy/draft"}'::jsonb, INTERVAL '1 day'),
    (NULL, '{"jobTitle": "데이터 플랫폼 엔지니어 (더미 초안)", "location": "서울"}'::jsonb, INTERVAL '4 days')
) AS d (company_name, content, age)
LEFT JOIN company c ON c.company_name = d.company_name
WHERE NOT EXISTS (SELECT 1 FROM drafts o WHERE o.kind = 'JOB' AND o.content @> d.content);


-- The same for interviews. The first one has everything but its time.
INSERT INTO drafts (kind, content, created_at, updated_at)
SELECT 'INTERVIEW', d.content || jsonb_build_object('jobId', j.id::text, 'date', to_char(current_date + d.in_days, 'YYYY-MM-DD')),
    now() - d.age, now() - d.age
FROM (VALUES
    ('모아페이먼츠 (더미)', '결제 서버 개발자', '{"title": "임원 면접 (더미 초안)", "type": "ON_SITE_FINAL", "format": "ON_SITE"}'::jsonb, 15, INTERVAL '20 minutes'),
    ('아라클라우드 (더미)', '클라우드 백엔드 개발자', '{"title": "실무 면접 (더미 초안)", "type": "HIRING_MANAGER", "time": "14:00"}'::jsonb, 8, INTERVAL '1 day')
) AS d (company_name, job_title, content, in_days, age)
JOIN company c ON c.company_name = d.company_name
JOIN jobs j ON j.company_id = c.id AND j.job_title = d.job_title
WHERE NOT EXISTS (SELECT 1 FROM drafts o WHERE o.kind = 'INTERVIEW' AND o.content @> d.content);
