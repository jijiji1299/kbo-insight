# KBO Insight

KBO 프로야구 선수 기록 조회 및 분석 서비스입니다.

| 구분 | 기술 |
|------|------|
| Backend | Python, FastAPI |
| Frontend | React (Vite + TypeScript) |
| Database | PostgreSQL |
| ORM | SQLAlchemy |

**개발 범위:** **삼성 라이온즈** 중심 (2024~2026). 비교용으로 **기아**, **KT** 타·투 기록을 함께 적재할 수 있습니다.

## 시연 화면

캡처는 [`docs/screenshots/`](docs/screenshots/)에 둡니다.

### 대시보드 (`/dashboard`)

![대시보드](docs/screenshots/dashboard.png)

### 타자

**시즌** (`/batting`)

![타자 시즌](docs/screenshots/batting-season.png)

**순위** (`/batting/leaderboard`)

![타자 순위](docs/screenshots/batting-leaderboard.png)

**비교** (`/batting/compare`, `/batting/compare/power`)

![타자 비교](docs/screenshots/batting-compare.png)

**선수 상세** (검색 후)

![타자 선수 상세](docs/screenshots/batting-player.png)

### 투수

**시즌** (`/pitching`)

![투수 시즌](docs/screenshots/pitching-season.png)

**순위** (`/pitching/leaderboard`)

![투수 순위](docs/screenshots/pitching-leaderboard.png)

**비교** (`/pitching/compare`)

![투수 비교](docs/screenshots/pitching-compare.png)

**선수 상세** (검색 후)

![투수 선수 상세](docs/screenshots/pitching-player.png)

### 구단 비교 (`/teams/compare`)

![구단 비교](docs/screenshots/teams-compare.png)

## 데이터 (CSV)

| 파일 | 테이블 |
|------|--------|
| `data/samsung_batting_stats_full_2024_2026.csv` | `batting_stats` |
| `data/samsung_pitching_stats_2024_2026.csv` | `pitching_stats` |
| `data/kia_batting_stats_2024_2026.csv` | `batting_stats` |
| `data/kia_pitching_stats_2024_2026.csv` | `pitching_stats` |
| `data/kt_batting_stats_2024_2026.csv` | `batting_stats` |
| `data/kt_pitching_stats_2024_2026.csv` | `pitching_stats` |

CSV `팀명`이 `KIA`인 행은 적재 시 **`기아`** 로 저장합니다. `KT`는 그대로 **`KT`** 입니다 (`IMPORT_TEAM_NAMES=삼성,기아,KT`).

선수 마스터 `players`는 CSV의 `선수명`·`팀명`(또는 이적 설정)으로 생성되며, `batting_stats`·`pitching_stats`의 `player_id`로 연결됩니다. `primary_role`은 기본적으로 투수 stat 존재 여부와 **PA>0** 타자 stat으로 자동 설정됩니다 (`batter` / `pitcher` / `two_way`).

- 동명이인(예: 이승현 좌/우, 김태훈 투/타): [`data/player_homonyms.yaml`](data/player_homonyms.yaml)
- **이적** (최형우·임기영 기아→삼성, 최원준·한승택 기아→KT, 이호연 KT→기아): [`data/player_transfers.yaml`](data/player_transfers.yaml) — `players` **1행**, 시즌·팀별 기록은 stat 테이블의 `team_name`
- **정규 포지션** (김기훈 투수, 박정우 타자 등 부수 기록): [`data/player_canonical_roles.yaml`](data/player_canonical_roles.yaml)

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
# 전 구단 비우고 재적재 (삼성 → 기아 → KT, players·이적 반영)
python -m app.commands.import_all --reset

# 삼성만 (기존과 동일)
python -m app.commands.import_all
```

이미 stat 테이블만 있는 DB에 `players`·`player_id`를 붙일 때 (**venv 활성화 후** `python` 사용 — 시스템 Python이면 `sqlalchemy` 미설치 오류):

```powershell
.\.venv\Scripts\Activate.ps1
python -m app.commands.backfill_players
# venv 없이 한 번만: .\.venv\Scripts\python.exe -m app.commands.backfill_players
```

venv가 없거나 패키지가 없으면 먼저 `pip install -r requirements.txt` (위 로컬 실행 절차와 동일).

기록 컬럼 한글 COMMENT (`data/stat_glossary.json`)를 DB에 반영 (위와 같이 **venv 활성화 후** `python` 사용 — 시스템 Python이면 `sqlalchemy` 미설치 오류):

```powershell
python -m app.commands.apply_column_comments
# venv 없이 한 번만: .\.venv\Scripts\python.exe -m app.commands.apply_column_comments
```

개발용으로 테이블을 비우고 다시 쌓을 때는 `import_all --reset`을 사용합니다 (`players`와 FK를 함께 채움).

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
| 타자 시즌 | `/batting` |
| 타자 순위 | `/batting/leaderboard` |
| 타자 비교 (선수별 / 장타×생산력) | `/batting/compare`, `/batting/compare/power` |
| 투수 시즌 | `/pitching` |
| 투수 순위 | `/pitching/leaderboard` |
| 투수 비교 | `/pitching/compare` |
| **구단 비교** (삼성 vs 기아) | `/teams/compare` |

이전 타자·구단 URL(`/`, `/leaderboard`, `/compare`, `/players/:id`, `/compare/teams`, `/batting/power-scatter`)은 새 경로로 자동 리다이렉트됩니다.

구단 비교(`/teams/compare`)는 **기준 삼성** + 툴바 **상대 구단** 셀렉트(삼성 제외, 현재 기아)로 동작합니다. 덤벨·막대·레이더·다년 추세·Top5 막대·butterfly 위주로 표시합니다. **장타×생산력(ISOP·GPA 버블)** 은 `/batting/compare/power`에서 봅니다. **정통 팀 OPS**, **포지션**, **WAR**는 미제공입니다.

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
| GET | `/api/batting/summary?year=` | 팀 합계·팀 타율·팀 SLG (`team`, 기본 삼성) |
| GET | `/api/batting/compare?year=&players=` | 2~5명 비교 (쉼표 구분, 적재된 모든 구단) |
| GET | `/api/batting/power-scatter?year=&team=&opponent=` | ISOP·GPA 버블 (`team=all` 시 삼성+`opponent`, 기본 상대 기아) |

투수: `/api/pitching/*` — 동일 패턴 (`team`, `min_ip`, ERA/WHIP 리더보드는 낮을수록 상위). `/pitching/compare`도 구단 제한 없음.

### 구단 비교 API

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/teams` | 적재된 팀 목록 |
| GET | `/api/teams/compare/overview?year=` | 삼성·기아 팀 요약 (`focus`, `opponent`) |
| GET | `/api/teams/compare/leaderboards?year=` | 양팀 타자·투수 순위 (`min_ab`, `min_ip`) |
| GET | `/api/teams/compare/insights?year=` | SLG·투수력 요약, GPA 상위 5명 |
| GET | `/api/teams/compare/trends` | 양팀 다년 타율·ERA 추세 |

선수 상세·트렌드·비교는 **선수 `id` 또는 `display_name`**(예: `이승현(좌)`)으로 조회합니다. 동명이인인데 이름만 넣으면 API는 409를 반환합니다.

## DBeaver

Host `127.0.0.1`, Port `5432`, DB `kbo_insight`, User `postgres`, 비밀번호는 `.env` 참고.

## 라이선스

(추후 정의)