# KBO Insight

KBO 프로야구 선수 기록 조회 및 분석 서비스입니다.

| 구분 | 기술 |
|------|------|
| Backend | Python, FastAPI |
| Frontend | React (추후 구성) |
| Database | PostgreSQL |
| ORM | SQLAlchemy |

**개발 범위:** KBO 10구단 중 **삼성 라이온즈** 타자 기록만 (2024~2026).

## 디렉터리 구조

```
kbo-insight/
├── backend/          # FastAPI API 서버
├── frontend/         # React (미구성)
├── data/             # samsung_batting_stats_full_2024_2026.csv
└── docs/
```

## 데이터 (CSV)

파일: `data/samsung_batting_stats_full_2024_2026.csv`

현재 CSV에 포함된 지표: 타율·타수·안타·장타·땅볼/뜬공·결승타·볼넷/삼진 비율·ISOP·XR·GPA 등.  
KBO 용어집 가운데 **BB·SO·OBP·OPS·SLG(단독 컬럼)** 등은 이 CSV에 없습니다.  
**BB/K**(볼넷/삼진 비율), **ISOP**(순수장타율), **XR**(추정득점), **GPA**((1.8×출루율+장타율)/4) 등은 CSV 값을 그대로 저장합니다.  
**SLG**(장타율)는 컬럼이 없어 응답 시 `TB/AB`로 계산한 `slg`만 제공합니다.

동일 시즌 **동명이인**(예: 김태훈)은 별도 행으로 적재됩니다. `/compare`는 해당 시즌 **AB가 가장 큰** 행을 사용합니다.

## 사전 요구 사항

- Python 3.10+
- PostgreSQL

## 로컬 실행 (Backend)

### 1. 가상 환경 및 의존성

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. 환경 변수

```powershell
copy .env.example .env
```

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/kbo_insight
```

PostgreSQL에 DB 생성 (예: `createdb -U postgres -h 127.0.0.1 kbo_insight`).

### 3. CSV → DB 적재

`backend` 디렉터리에서:

```powershell
python -m app.commands.import_batting
```

기본 CSV 경로: `../data/samsung_batting_stats_full_2024_2026.csv` (`config.data_csv_path`로 변경 가능).

### 4. 서버 기동

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 5. 확인

| 항목 | URL |
|------|-----|
| 헬스 체크 | http://localhost:8000/api/health |
| Swagger | http://localhost:8000/docs |
| 시즌 목록 | http://localhost:8000/api/batting/seasons |
| 2025 타자 목록 | http://localhost:8000/api/batting/stats?year=2025 |
| 리더보드 (GPA) | http://localhost:8000/api/batting/leaderboard?year=2025&metric=gpa |

## Batting API 요약

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/batting/seasons` | 적재된 시즌 |
| GET | `/api/batting/stats?year=` | 시즌별 목록 (`sort_by`, `min_ab`, 페이지) |
| GET | `/api/batting/stats/{id}` | 단건 |
| GET | `/api/batting/players?q=` | 선수명 검색 |
| GET | `/api/batting/players/{name}/stats` | 선수 시즌별 기록 |
| GET | `/api/batting/players/{name}/trends` | 연도별 트렌드 |
| GET | `/api/batting/leaderboard` | 지표별 Top N |
| GET | `/api/batting/summary?year=` | 팀 합계·팀 타율 |
| GET | `/api/batting/compare?year=&players=` | 2~5명 비교 (쉼표 구분) |

## API 레이어

- **routers** — HTTP
- **schemas** — Pydantic
- **services** — 조회·집계
- **models** — SQLAlchemy

## 라이선스

(추후 정의)