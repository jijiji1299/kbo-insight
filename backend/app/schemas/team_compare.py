from decimal import Decimal

from pydantic import BaseModel, Field

from app.schemas.batting import BattingStatRead, BattingSummaryResponse
from app.schemas.pitching import PitchingStatRead, PitchingSummaryResponse


class TeamListResponse(BaseModel):
    teams: list[str]


class TeamSideSummary(BaseModel):
    team_name: str
    batting: BattingSummaryResponse
    pitching: PitchingSummaryResponse


class TeamCompareOverviewResponse(BaseModel):
    season_year: int
    focus_team: str
    opponent_team: str
    focus: TeamSideSummary
    opponent: TeamSideSummary


class DualLeaderboardSide(BaseModel):
    team_name: str
    batting_metric: str
    pitching_metric: str
    batting: list[BattingStatRead]
    pitching: list[PitchingStatRead]


class TeamCompareLeaderboardsResponse(BaseModel):
    season_year: int
    min_ab: int
    min_ip: float
    limit: int
    focus: DualLeaderboardSide
    opponent: DualLeaderboardSide


class TopBatterEntry(BaseModel):
    player_id: int
    player_name: str
    display_name: str | None = None
    team_name: str
    gpa: Decimal | None = None
    xr: Decimal | None = None
    hr: int = 0
    avg: Decimal | None = None


class TeamCompareTrendPoint(BaseModel):
    season_year: int
    focus_team_avg: Decimal | None = None
    opponent_team_avg: Decimal | None = None
    focus_team_slg: Decimal | None = None
    opponent_team_slg: Decimal | None = None
    focus_team_era: Decimal | None = None
    opponent_team_era: Decimal | None = None


class TeamCompareTrendsResponse(BaseModel):
    focus_team: str
    opponent_team: str
    points: list[TeamCompareTrendPoint]


class TeamInsightsResponse(BaseModel):
    season_year: int
    focus_team: str
    opponent_team: str
    focus_higher_slg: bool | None = Field(
        None, description="focus 팀 SLG가 opponent보다 높으면 True"
    )
    opponent_better_pitching: bool | None = Field(
        None, description="opponent ERA+WHIP 종합 우위 여부"
    )
    summaries: list[str] = Field(default_factory=list)
    top_batter_focus: TopBatterEntry | None = None
    top_batter_opponent: TopBatterEntry | None = None
    top_batter_overall: TopBatterEntry | None = None
    top_batters_focus: list[TopBatterEntry] = Field(default_factory=list)
    top_batters_opponent: list[TopBatterEntry] = Field(default_factory=list)