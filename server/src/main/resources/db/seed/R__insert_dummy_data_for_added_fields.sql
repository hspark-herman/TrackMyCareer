-- Dummy data for the fields that V2 to V8 added or changed, applied only with the dev profile.
-- It has its own companies and jobs, because R__insert_dummy_data.sql never changes the rows it has already added.
-- Flyway runs this file again whenever it changes. The same rules apply: a job is skipped when its company already has
-- one with the same title, interviews and notes are added only to jobs inserted in the same run, and existing rows are
-- never changed. Dates are relative to the day this file runs.
-- Settings are left out: without a row every setting has its default, and a row could replace what was chosen.

-- V2: industry. The last company has no jobs.
INSERT INTO company (company_name, industry, about, created_at, updated_at)
SELECT d.company_name, d.industry, d.about, now() - INTERVAL '45 days', now() - INTERVAL '45 days'
FROM (VALUES
    ('가온핀테크 (더미)', '핀테크', '개인 자산 관리와 송금 앱을 운영합니다.'),
    ('해솔로지스 (더미)', '물류', '화물 배차와 창고 관리 서비스를 제공합니다.'),
    ('노스윈드랩스 (더미)', '글로벌 SaaS', '여러 나라에서 원격으로 일하는 개발자 도구 회사입니다.'),
    ('늘봄에이아이 (더미)', '인공지능', '아직 등록한 공고가 없는 회사입니다.')
) AS d (company_name, industry, about)
ON CONFLICT (company_name) DO NOTHING;

-- V2: archived_at. V3: team, first_response_date, salary amounts, and a time for the deadline.
WITH job_data (
    company_name, job_title, team, job_description, job_url, applied_status, applied_days_ago, response_days_ago,
    deadline_in_days, deadline_at, source, location, work_type, salary_currency, salary_min, salary_max, salary_range,
    created_days_ago, archived_days_ago
) AS (
    VALUES
    -- Due at a time other than the end of the day
    ('가온핀테크 (더미)', 'iOS 개발자', '모바일', E'## 주요 업무\n\n- Swift로 송금 화면 개발\n- **접근성** 개선', 'https://example.com/dummy/101', 'SAVED', NULL, NULL, 2, '18:00', '원티드', '서울 영등포구', 'HYBRID', 'KRW', 55000000, 75000000, NULL, 4, NULL),
    -- Has only the old salary text
    ('해솔로지스 (더미)', '배차 시스템 개발자', '배차', '화물 기사와 화주를 연결하는 배차 API를 개발합니다.', 'https://example.com/dummy/102', 'SAVED', NULL, NULL, 1, '12:00', '사람인', '인천 연수구', 'ON_SITE', NULL, NULL, NULL, '면접 후 협의', 3, NULL),
    -- Salaries in other currencies
    ('노스윈드랩스 (더미)', '개발자 경험 엔지니어', '개발자 도구', 'SDK와 기술 문서를 만듭니다.', 'https://example.com/dummy/103', 'APPLIED', 5, NULL, NULL, NULL, 'LinkedIn', '베를린 (원격)', 'REMOTE', 'EUR', 70000, 90000, NULL, 9, NULL),
    ('해솔로지스 (더미)', '일본 법인 백엔드 개발자', '해외 물류', '일본 창고 관리 시스템을 개발합니다.', 'https://example.com/dummy/104', 'APPLIED', 7, NULL, 6, '17:00', '회사 홈페이지', '도쿄', 'ON_SITE', 'JPY', 7000000, 9000000, NULL, 11, NULL),
    ('노스윈드랩스 (더미)', '시니어 백엔드 개발자', '인프라', E'## 주요 업무\n\n- 여러 리전의 API 운영\n- 장애 대응 자동화', 'https://example.com/dummy/105', 'INTERVIEWING', 16, 11, NULL, NULL, 'LinkedIn', '뉴욕 (원격)', 'REMOTE', 'USD', 120000, 150000, NULL, 20, NULL),
    ('가온핀테크 (더미)', '프로덕트 디자이너', '디자인 시스템', '송금 앱의 디자인 시스템을 관리합니다.', 'https://example.com/dummy/106', 'INTERVIEWING', 15, 10, NULL, NULL, '지인 추천', '서울 영등포구', 'HYBRID', 'KRW', 50000000, 70000000, NULL, 19, NULL),
    -- Archived: one that ended, and one whose deadline passed
    ('가온핀테크 (더미)', '보안 엔지니어', '정보 보호', '서비스 취약점을 점검하고 개선합니다.', 'https://example.com/dummy/107', 'REJECTED', 30, 24, NULL, NULL, '잡코리아', '서울 영등포구', 'ON_SITE', 'KRW', 60000000, 80000000, NULL, 34, 5),
    ('해솔로지스 (더미)', '물류 데이터 엔지니어', '데이터', '배송 이력 데이터 파이프라인을 운영합니다.', 'https://example.com/dummy/108', 'SAVED', NULL, NULL, -12, '23:59', '원티드', '인천 연수구', 'HYBRID', NULL, NULL, NULL, NULL, 28, 8)
),
new_jobs AS (
    INSERT INTO jobs (
        company_id, job_title, team, job_description, job_url, applied_status, applied_date, first_response_date,
        deadline, source, location, work_type, salary_currency, salary_min, salary_max, salary_range, created_at,
        updated_at, archived_at
    )
    SELECT c.id, d.job_title, d.team, d.job_description, d.job_url, d.applied_status, CURRENT_DATE - d.applied_days_ago,
           CURRENT_DATE - d.response_days_ago, CURRENT_DATE + d.deadline_in_days + d.deadline_at::time, d.source,
           d.location, d.work_type, d.salary_currency, d.salary_min, d.salary_max, d.salary_range,
           now() - make_interval(days => d.created_days_ago),
           now() - make_interval(days => coalesce(d.archived_days_ago, d.created_days_ago)),
           now() - make_interval(days => d.archived_days_ago)
    FROM job_data d
    JOIN company c ON c.company_name = d.company_name
    WHERE NOT EXISTS (SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.job_title = d.job_title)
    RETURNING id, company_id, job_title
),
-- V4: every field of an interview. V8: reminders. The time is that of the time zone, and is stored in Seoul time.
new_interviews AS (
    INSERT INTO interviews (job_id, interview_at, title, type, stage, stage_total, duration_minutes, time_zone, format,
        place, prep_note, review, result, result_date, remind_24h, remind_1h, remind_10m, created_at, updated_at)
    SELECT j.id, (CURRENT_DATE + d.in_days + d.at::time) AT TIME ZONE d.time_zone AT TIME ZONE 'Asia/Seoul', d.title,
        d.type, d.stage, d.stage_total, d.minutes, d.time_zone, d.format, d.place, d.prep_note, d.review, d.result,
        CURRENT_DATE + d.result_in_days, d.remind_24h, d.remind_1h, d.remind_10m,
        now() - make_interval(days => greatest(2, 2 - d.in_days)), now() - make_interval(days => greatest(1, -d.in_days))
    FROM (VALUES
        ('노스윈드랩스 (더미)', '시니어 백엔드 개발자', -9, '09:00', '채용 담당자 통화', 'RECRUITER_CALL', 1, 3, 30, 'America/New_York', 'PHONE', '+1 212-555-0100', '영어 자기소개 준비하기', '근무 시간대와 비자를 이야기함.', 'PASSED', -7, TRUE, TRUE, FALSE),
        ('노스윈드랩스 (더미)', '시니어 백엔드 개발자', 3, '09:00', '시스템 설계 면접', 'SYSTEM_DESIGN', 2, 3, 90, 'America/New_York', 'VIDEO', 'https://meet.example.com/dummy-101', '여러 리전의 데이터 복제 방식 복습하기', NULL, NULL, NULL, TRUE, TRUE, TRUE),
        -- From before V4: neither type nor format is known.
        ('가온핀테크 (더미)', '프로덕트 디자이너', -8, '09:00', '면접', NULL, NULL, NULL, 60, 'Asia/Seoul', NULL, NULL, NULL, '포트폴리오를 간단히 소개함.', NULL, NULL, FALSE, FALSE, FALSE),
        ('가온핀테크 (더미)', '프로덕트 디자이너', 1, '14:00', '포트폴리오 발표', 'PORTFOLIO', 2, 3, 60, 'Asia/Seoul', 'ON_SITE', '서울 영등포구 (더미) 12층', '발표 자료 20분 분량으로 줄이기', NULL, NULL, NULL, TRUE, TRUE, FALSE),
        ('가온핀테크 (더미)', '보안 엔지니어', -20, '16:00', '실무 책임자 면접', 'HIRING_MANAGER', 2, 3, 60, 'Asia/Seoul', 'VIDEO', 'https://meet.example.com/dummy-102', NULL, '모의 해킹 경험이 부족했음.', 'FAILED', -17, TRUE, FALSE, FALSE)
    ) AS d (company_name, job_title, in_days, at, title, type, stage, stage_total, minutes, time_zone, format, place,
        prep_note, review, result, result_in_days, remind_24h, remind_1h, remind_10m)
    JOIN company c ON c.company_name = d.company_name
    JOIN new_jobs j ON j.company_id = c.id AND j.job_title = d.job_title
    RETURNING id, job_id, title
),
new_interviewers AS (
    INSERT INTO interviewers (interview_id, name, role)
    SELECT i.id, d.name, d.role
    FROM (VALUES
        ('노스윈드랩스 (더미)', '시니어 백엔드 개발자', '시스템 설계 면접', '한유진', '인프라 리드'),
        ('노스윈드랩스 (더미)', '시니어 백엔드 개발자', '시스템 설계 면접', '문하람', NULL),
        ('가온핀테크 (더미)', '프로덕트 디자이너', '포트폴리오 발표', '정다은', '디자인 팀장')
    ) AS d (company_name, job_title, title, name, role)
    JOIN company c ON c.company_name = d.company_name
    JOIN new_jobs j ON j.company_id = c.id AND j.job_title = d.job_title
    JOIN new_interviews i ON i.job_id = j.id AND i.title = d.title
)
-- V5: updated_at. The first note was changed after it was written.
INSERT INTO notes (job_id, note, created_at, updated_at)
SELECT j.id, d.note, now() - make_interval(days => d.days_ago), now() - make_interval(days => d.updated_days_ago)
FROM (VALUES
    ('노스윈드랩스 (더미)', '시니어 백엔드 개발자', '면접은 뉴욕 시간 기준이라 한국 시간으로 다시 확인하기', 7, 1),
    ('가온핀테크 (더미)', '프로덕트 디자이너', '발표 자료는 PDF로도 준비하기', 2, 2),
    ('가온핀테크 (더미)', '보안 엔지니어', '보관한 공고의 메모. 보안 자격증을 먼저 준비하기', 16, 16)
) AS d (company_name, job_title, note, days_ago, updated_days_ago)
JOIN company c ON c.company_name = d.company_name
JOIN new_jobs j ON j.company_id = c.id AND j.job_title = d.job_title;
