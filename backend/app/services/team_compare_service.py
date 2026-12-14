from __future__ import annotations

from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select, union
from sqlalchemy.orm import Session

from app.models.batting_stat import BattingStat, SAMSUNG_TEAM_NAME
from app.models.pitching_stat import PitchingStat
from app.schemas.batting import BattingStatRead
from app.schemas.team_compare import (
    DualLeaderboardSide,
    TeamCompareLeaderboardsResponse,
    TeamCompareOverviewResponse,
    TeamCompareTrendPoint,
    TeamCompareTrendsResponse,
    TeamInsightsResponse,
    TeamListResponse,
    TeamSideSummary,
    TopBatterEntry,
)
from app.services import batting_service, pitching_service
DEFAULT_OPPONENT = "기아"


def list_teams(db: Session) -> TeamListResponse:
    bat = select(BattingStat.team_name.label("team_name"))
    pit = select(PitchingStat.team_name.label("team_name"))
    combined = union(bat, pit).subquery()
    teams = list(
        db.execute(select(combined.c.team_name).distinct().order_by(combined.c.team_name))
        .scalars()
        .all()
    )
    return TeamListResponse(teams=teams)


def compare_overview(
    db: Session,
    year: int,
    focus_team: str = SAMSUNG_TEAM_NAME,
    opponent_team: str = DEFAULT_OPPONENT,
) -> TeamCompareOverviewResponse:
    focus = TeamSideSummary(
        team_name=focus_team,
        batting=batting_service.season_summary(db, year, team_name=focus_team),
        pitching=pitching_service.season_summary(db, year, team_name=focus_team),
    )
    opponent = TeamSideSummary(
        team_name=opponent_team,
        batting=batting_service.season_summary(db, year, team_name=opponent_team),
        pitching=pitching_service.season_summary(db, year, team_name=opponent_team),
    )
    return TeamCompareOverviewResponse(
        season_year=year,
        focus_team=focus_team,
        opponent_team=opponent_team,
        focus=focus,
        opponent=opponent,
    )


def compare_leaderboards(
    db: Session,
    year: int,
    *,
    focus_team: str = SAMSUNG_TEAM_NAME,
    opponent_team: str = DEFAULT_OPPONENT,
    batting_metric: str = "gpa",
    pitching_metric: str = "era",
    min_ab: int = 100,
    min_ip: float = 20,
    limit: int = 15,
) -> TeamCompareLeaderboardsResponse:
    focus_bat = batting_service.leaderboard(
        db,
        year,
        metric=batting_metric,
        min_ab=min_ab,
        limit=limit,
        team_name=focus_team,
    )
    opp_bat = batting_service.leaderboard(
        db,
        year,
        metric=batting_metric,
        min_ab=min_ab,
        limit=limit,
        team_name=opponent_team,
    )
    focus_pit = pitching_service.leaderboard(
        db,
        year,
        metric=pitching_metric,
        min_ip=min_ip,
        limit=limit,
        team_name=focus_team,
    )
    opp_pit = pitching_service.leaderboard(
        db,
        year,
        metric=pitching_metric,
        min_ip=min_ip,
        limit=limit,
        team_name=opponent_team,
    )
    return TeamCompareLeaderboardsResponse(
        season_year=year,
        min_ab=min_ab,
        min_ip=min_ip,
        limit=limit,
        focus=DualLeaderboardSide(
            team_name=focus_team,
            batting_metric=batting_metric,
            pitching_metric=pitching_metric,
            batting=focus_bat.items,
            pitching=focus_pit.items,
        ),
        opponent=DualLeaderboardSide(
            team_name=opponent_team,
            batting_metric=batting_metric,
            pitching_metric=pitching_metric,
            batting=opp_bat.items,
            pitching=opp_pit.items,
        ),
    )


def _to_top_entry(read: BattingStatRead) -> TopBatterEntry:
    return TopBatterEntry(
        player_id=read.player_id,
        player_name=read.player_name,
        display_name=read.display_name,
        team_name=read.team_name,
        gpa=read.gpa,
        xr=read.xr,
        hr=read.hr,
        avg=read.avg,
    )


def _pick_overall_top(
    focus: TopBatterEntry | None,
    opponent: TopBatterEntry | None,
) -> TopBatterEntry | None:
    if focus is None and opponent is None:
        return None
    if focus is None:
        return opponent
    if opponent is None:
        return focus

    def score(e: TopBatterEntry) -> tuple[Decimal, Decimal]:
        gpa = e.gpa if e.gpa is not None else Decimal("-1")
        xr = e.xr if e.xr is not None else Decimal("-1")
        return (gpa, xr)

    return focus if score(focus) >= score(opponent) else opponent


def compare_insights(
    db: Session,
    year: int,
    *,
    focus_team: str = SAMSUNG_TEAM_NAME,
    opponent_team: str = DEFAULT_OPPONENT,
    min_ab: int = 100,
    min_ip: float = 20,
    top_n: int = 5,
) -> TeamInsightsResponse:
    try:
        overview = compare_overview(db, year, focus_team, opponent_team)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="비교 데이터 없음",
        ) from exc

    f_bat = overview.focus.batting
    o_bat = overview.opponent.batting
    f_pit = overview.focus.pitching
    o_pit = overview.opponent.pitching

    focus_higher_slg: bool | None = None
    if f_bat.team_slg is not None and o_bat.team_slg is not None:
        focus_higher_slg = f_bat.team_slg > o_bat.team_slg

    opponent_better_pitching: bool | None = None
    if (
        f_pit.team_era is not None
        and o_pit.team_era is not None
        and f_pit.team_whip is not None
        and o_pit.team_whip is not None
    ):
        opp_era_better = o_pit.team_era < f_pit.team_era
        opp_whip_better = o_pit.team_whip < f_pit.team_whip
        opponent_better_pitching = opp_era_better and opp_whip_better

    summaries: list[str] = []
    if focus_higher_slg is True:
        summaries.append(
            f"{focus_team} 팀 SLG({f_bat.team_slg})가 {opponent_team}({o_bat.team_slg})보다 높습니다."
        )
    elif focus_higher_slg is False:
        summaries.append(
            f"{opponent_team} 팀 SLG가 {focus_team}보다 높습니다."
        )

    if opponent_better_pitching is True:
        summaries.append(
            f"{opponent_team} 투수가 팀 ERA·WHIP 모두에서 {focus_team}보다 우수합니다."
        )
    elif opponent_better_pitching is False:
        summaries.append(
            f"{focus_team} 투수가 ERA·WHIP 모두에서 {opponent_team}보다 우수하거나 동등합니다."
        )

    focus_top_board = batting_service.leaderboard(
        db, year, metric="gpa", min_ab=min_ab, limit=top_n, team_name=focus_team
    )
    opp_top_board = batting_service.leaderboard(
        db, year, metric="gpa", min_ab=min_ab, limit=top_n, team_name=opponent_team
    )

    top_focus = (
        _to_top_entry(focus_top_board.items[0]) if focus_top_board.items else None
    )
    top_opp = _to_top_entry(opp_top_board.items[0]) if opp_top_board.items else None
    top_overall = _pick_overall_top(top_focus, top_opp)

    if top_overall is not None:
        summaries.append(
            f"양 팀 중 GPA 최고 타자: {top_overall.display_name or top_overall.player_name} "
            f"({top_overall.team_name}, GPA {top_overall.gpa})"
        )

    return TeamInsightsResponse(
        season_year=year,
        focus_team=focus_team,
        opponent_team=opponent_team,
        focus_higher_slg=focus_higher_slg,
        opponent_better_pitching=opponent_better_pitching,
        summaries=summaries,
        top_batter_focus=top_focus,
        top_batter_opponent=top_opp,
        top_batter_overall=top_overall,
        top_batters_focus=[_to_top_entry(i) for i in focus_top_board.items],
        top_batters_opponent=[_to_top_entry(i) for i in opp_top_board.items],
    )


def _seasons_for_team_pair(
    db: Session,
    focus_team: str,
    opponent_team: str,
) -> list[int]:
    stmt = (
        select(BattingStat.season_year)
        .where(BattingStat.team_name.in_([focus_team, opponent_team]))
        .distinct()
        .order_by(BattingStat.season_year.asc())
    )
    return list(db.execute(stmt).scalars().all())


def compare_trends(
    db: Session,
    *,
    focus_team: str = SAMSUNG_TEAM_NAME,
    opponent_team: str = DEFAULT_OPPONENT,
) -> TeamCompareTrendsResponse:
    points: list[TeamCompareTrendPoint] = []
    for season_year in _seasons_for_team_pair(db, focus_team, opponent_team):
        try:
            focus_bat = batting_service.season_summary(db, season_year, team_name=focus_team)
            opp_bat = batting_service.season_summary(db, season_year, team_name=opponent_team)
            focus_pit = pitching_service.season_summary(db, season_year, team_name=focus_team)
            opp_pit = pitching_service.season_summary(db, season_year, team_name=opponent_team)
        except HTTPException:
            continue
        points.append(
            TeamCompareTrendPoint(
                season_year=season_year,
                focus_team_avg=focus_bat.team_avg,
                opponent_team_avg=opp_bat.team_avg,
                focus_team_slg=focus_bat.team_slg,
                opponent_team_slg=opp_bat.team_slg,
                focus_team_era=focus_pit.team_era,
                opponent_team_era=opp_pit.team_era,
            )
        )
    if not points:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="추세 데이터 없음")
    return TeamCompareTrendsResponse(
        focus_team=focus_team,
        opponent_team=opponent_team,
        points=points,
    )