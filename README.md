# Track My Career

구직 활동을 한곳에서 관리하는 개인용 웹 앱입니다. 지원한 공고와 지원할 공고의 내용, 자기소개서, 면접 일정, 메모를 저장하고 다가오는 마감일을 확인할 수 있습니다.

한 사람이 자기 컴퓨터에서 실행해 쓰는 앱입니다. 로그인 기능이 없으므로 외부에서 접속할 수 있는 곳에 공개하지 마세요.

## 주요 기능

- **대시보드:** 지원, 면접, 오퍼, 불합격 현황과 7일 안에 마감되는 공고, 예정된 면접
- **모든 공고:** 공고명·회사명·메모 검색, 상태·회사·출처·근무 형태·근무지·마감일 필터, 표시할 항목 선택, 마감일 정렬, 보관한 공고 보기와 보관 해제
- **공고 상세:** 공고 내용, 회사 정보, 자기소개서, 면접, 메모, 지원 단계 변경과 보관
- **면접:** 다음 면접, 예정된 면접과 지난 면접 목록, 검색, 월간 캘린더, 면접 일정과 결과 기록
- **회사:** 회사별 공고 수와 진행 상황, 연봉, 가까운 마감, 평균 응답 기간, 카드와 표로 보기, 회사별 공고·면접·메모
- **메모:** 모든 공고의 메모를 한곳에서 보기
- **공고 관리:** 추가, 수정, 삭제, Markdown으로 쓰는 공고 내용, 중복 URL 경고, 저장하지 않은 변경 확인
- **설정:** 시작 화면, 한 주의 시작, 새 공고와 면접에 미리 채울 값을 정해 두기
- **알림:** 면접 24시간·1시간·10분 전과 공고 마감 하루 전에 브라우저 알림 받기 (앱이 열려 있을 때만)
- **캘린더 파일:** 예정된 면접을 Apple 캘린더, Outlook, Google 캘린더에서 가져올 수 있는 `.ics` 파일로 받기
- **CSV 내보내기:** 조건에 맞는 공고나 회사 목록을 엑셀에서 열 수 있는 파일로 저장
- **백업과 복원:** 모든 데이터를 파일 하나로 저장하고 다시 불러오기

Google 캘린더 연결, 자동 입력과 AI 기능은 시안까지 정해졌고 아직 개발 전입니다.

기능과 규칙, 데이터 구조, 개발 순서, v1에서 제외한 범위는 [project-scope.md](project-scope.md)에 있습니다.

## 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 백엔드 | Java 21, Spring Boot 4, Spring Data JPA, Flyway, Maven |
| 프론트엔드 | React 19, TypeScript, Vite 8, Tailwind CSS v4, shadcn/ui |
| 데이터베이스 | PostgreSQL |

## 시작하기

### 1. 준비물

- JDK 21
- Node.js 26 (LTS)
- PostgreSQL

Maven은 저장소에 포함된 Maven Wrapper가 내려받으므로 따로 설치하지 않아도 됩니다. 아래 명령은 Windows PowerShell 기준입니다. Git Bash, macOS, Linux에서는 `./mvnw.cmd` 대신 `./mvnw`를 쓰고, 환경 변수는 `export DB_PASSWORD='비밀번호'`처럼 설정하세요.

### 2. 데이터베이스 만들기

PostgreSQL에 `trackmycareer` 데이터베이스를 만듭니다. pgAdmin에서 만들어도 됩니다.

```powershell
& "C:\Program Files\PostgreSQL\19\bin\createdb.exe" -h localhost -p 5433 -U postgres trackmycareer
```

경로의 `19`는 설치한 PostgreSQL 버전에 맞게 바꾸세요. macOS와 Linux에서는 경로 대신 `createdb`만 쓰면 됩니다.

테이블은 백엔드를 처음 실행할 때 자동으로 만들어집니다.

> 이 앱은 기본적으로 **5433** 포트에 연결합니다. PostgreSQL을 기본 포트인 5432로 설치했다면 위 명령의 포트를 바꾸고, 다음 단계에서 `DB_URL`도 설정하세요.

### 3. 백엔드 실행

```powershell
cd server
$env:DB_PASSWORD = '비밀번호'
./mvnw.cmd spring-boot:run
```

접속 정보는 환경 변수로 바꿀 수 있습니다. 설정한 값은 그 터미널에서만 유지됩니다.

| 환경 변수 | 기본값 |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5433/trackmycareer` |
| `DB_USERNAME` | `postgres` |
| `DB_PASSWORD` | 없음 (반드시 설정) |

#### 더미 데이터 넣기 (선택)

화면을 확인할 예시 데이터가 필요하면 `dev` 프로필로 한 번 실행합니다. 이름에 `(더미)`가 붙은 회사와 공고, 면접, 메모가 추가되며, 기존 데이터는 바뀌지 않습니다. 날짜는 처음 넣은 날을 기준으로 정해집니다.

```powershell
./mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

데이터는 연결된 데이터베이스에 계속 남습니다. 실제 기록과 섞고 싶지 않다면 별도 데이터베이스를 만들어 `DB_URL`로 지정하세요.

### 4. 프론트엔드 실행

백엔드를 켜 둔 채로 저장소 폴더에서 새 터미널을 엽니다.

```powershell
cd frontend
npm install
npm run dev
```

브라우저에서 <http://localhost:5173>을 엽니다. `/api` 요청은 8080 포트의 백엔드로 전달됩니다.

## 백업과 복원

데이터는 이 컴퓨터의 PostgreSQL에만 저장되므로 정기적으로 백업해 두세요.

- **백업:** 오른쪽 위 톱니바퀴를 눌러 설정을 열고 **백업 파일 만들기**를 누릅니다. 받은 파일은 다른 드라이브나 클라우드에도 보관하세요. 자기소개서와 메모가 암호화되지 않은 채 들어 있으니 다른 사람과 공유하지 마세요.
- **복원:** 설정에서 **파일 선택**을 눌러 백업 파일을 고릅니다. 지금 있는 데이터는 모두 백업 내용으로 바뀝니다. 복원에 실패하면 기존 데이터가 그대로 남습니다.

이전 버전에서 만든 백업도 복원할 수 있습니다. 더 새로운 버전에서 만든 백업은 앱을 업데이트한 뒤 복원하세요.

## 테스트

| 위치 | 명령 | 필요한 것 |
| --- | --- | --- |
| `server/` | `./mvnw.cmd test` | 실행 중인 PostgreSQL, `DB_PASSWORD` |
| `frontend/` | `npm test` | 없음 |
| `frontend/` | `npm run lint` | 없음 |
| `frontend/` | `npm run build` | 없음 |

`npm run build`는 타입 검사도 함께 합니다.

## 문제 해결

- **백엔드가 데이터베이스에 연결하지 못할 때:** PostgreSQL이 실행 중인지, 포트가 `DB_URL`과 같은지, 백엔드를 실행한 터미널에 `DB_PASSWORD`를 설정했는지 확인하세요.
- **8080 포트가 이미 사용 중일 때:** 먼저 실행해 둔 백엔드가 있는지 확인하고 종료하세요.
- **화면은 열리지만 데이터를 불러오지 못할 때:** 백엔드가 8080 포트에서 실행 중인지 확인하세요.

## 폴더 구조

```text
server/            백엔드 (REST API)
frontend/          프론트엔드
UI Designs/v1/     화면 시안 (최신)
docs/              기능별 설계 문서와 구현 계획
project-scope.md   기능과 규칙
CLAUDE.md          개발 규칙과 구조 (Claude Code용)
```

API 요청 예시는 [Postman 컬렉션](server/docs/postman/job-api.postman_collection.json)을 가져와 확인할 수 있습니다.
