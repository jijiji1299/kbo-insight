# KBO Insight

KBO 프로야구 선수 기록 조회 및 분석 서비스입니다.

| 구분 | 기술 |
|------|------|
| Backend | Python, FastAPI |
| Frontend | React (Vite + TypeScript) |
| Database | PostgreSQL |
| ORM | SQLAlchemy |

**개발 범위:** KBO 10구단 중 **삼성 라이온즈** 타자·투수 기록 (2024~2026).

## 데이터 (CSV)

| 파일 | 테이블 |
|------|--------|
| `data/samsung_batting_stats_full_2024_2026.csv` | `batting_stats` |
| `data/samsung_pitching_stats_2024_2026.csv` | `pitching_stats` |

선수 마스터 `players`는 위 CSV의 `선수명`·`팀명`으로 생성되며, `batting_stats`·`pitching_stats`의 `player_id`로 연결됩니다. `primary_role`은 기록 존재 여부로 자동 설정됩니다 (`batter` / `pitcher` / `two_way`).

동명이인(예: 이승현 좌/우)은 [`data/player_homonyms.yaml`](data/player_homonyms.yaml)에서 시즌별 투수 `순위(era_rank)`로 구분합니다. DB에는 `disambiguation_key`·`display_name`(예: `이승현(좌)`)이 들어갑니다.

투수 **IP**는 `64 1/3`, `1/3` 등 야구 표기를 십진 이닝으로 저장합니다.

## 사전 요구 사항

- Python 3.10+
- PostgreSQL

## 로컬 실행 (Backend)

`backend` 디렉터리에서 실행합니다 (루트에서 `uvicorn` 실행 시 `No module named 'app'` 오류).

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

```powershell
python -m app.commands.import_batting
python -m app.commands.import_pitching
# 또는: python -m app.commands.import_all
```

이미 stat 테이블만 있는 DB에 `players`·`player_id`를 붙일 때:

```powershell
python -m app.commands.backfill_players
```

개발용으로 테이블을 비우고 다시 쌓아도 됩니다 (`import_all`이 `players`와 FK를 함께 채움).

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 확인

| 항목 | URL |
|------|-----|
| 헬스 체크 | http://localhost:8000/api/health |
| Swagger | http://localhost:8000/docs |
| 시즌 목록 | http://localhost:8000/api/batting/seasons |
| 2025 타자 목록 | http://localhost:8000/api/batting/stats?year=2025 |
| 리더보드 (GPA) | http://localhost:8000/api/batting/leaderboard?year=2025&metric=gpa |

## 로컬 실행 (Frontend)

```powershell
cd frontend
npm install
npm run dev
```

http://localhost:5173

| 화면 | 경로 |
|------|------|
| **대시보드** (차트) | `/dashboard` |
| 타자 시즌 | `/` |
| 타자 순위 | `/leaderboard` |
| 투수 시즌 | `/pitching` |
| 투수 순위 | `/pitching/leaderboard` |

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

투수: `/api/pitching/*` — 동일 패턴 (`min_ip`, ERA/WHIP 리더보드는 낮을수록 상위).

## DBeaver

Host `127.0.0.1`, Port `5432`, DB `kbo_insight`, User `postgres`, 비밀번호는 `.env` 참고.

## 라이선스

(추후 정의)