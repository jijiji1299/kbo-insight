from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, computed_field


class BattingStatRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    season_year: int
    avg_rank: int | None = Field(None, description="팀 내 타율 순위")
    player_id: int
    player_name: str
    display_name: str | None = None
    team_name: str
    avg: Decimal | None = Field(None, description="타율(AVG)")
    games: int = Field(description="경기(G)")
    pa: int = Field(description="타석(PA)")
    ab: int = Field(description="타수(AB)")
    runs: int = Field(description="득점(R)")
    hits: int = Field(description="안타(H)")
    doubles: int = Field(description="2루타(2B)")
    triples: int = Field(description="3루타(3B)")
    hr: int = Field(description="홈런(HR)")
    tb: int = Field(description="루타(TB)")
    rbi: int = Field(description="타점(RBI)")
    sac: int = Field(description="희생번트(SAC)")
    sf: int = Field(description="희생플라이(SF)")
    xbh: int = Field(description="장타(XBH)")
    go: int = Field(description="땅볼(GO)")
    ao: int = Field(description="뜬공(AO)")
    go_ao: Decimal | None = Field(None, description="땅볼/뜬공(GO/AO)")
    gw_rbi: int = Field(description="결승타(GW RBI)")
    bb_k: Decimal | None = Field(None, description="볼넷/삼진(BB/K)")
    pitches_per_pa: Decimal | None = Field(None, description="투구수/타석(P/PA)")
    isop: Decimal | None = Field(None, description="순수장타율(ISOP)")
    xr: Decimal | None = Field(None, description="추정득점(XR)")
    gpa: Decimal | None = Field(
        None, description="GPA — (1.8×출루율+장타율)/4 (CSV 제공값)"
    )

    @computed_field  # type: ignore[prop-decorator]
    @property
    def slg(self) -> Decimal | None:
        if self.ab <= 0:
            return None
        return (Decimal(self.tb) / Decimal(self.ab)).quantize(Decimal("0.001"))

    @computed_field  # type: ignore[prop-decorator]
    @property
    def singles(self) -> int:
        value = self.hits - self.doubles - self.triples - self.hr
        return max(value, 0)


class BattingStatListResponse(BaseModel):
    season_year: int
    total: int
    items: list[BattingStatRead]


class SeasonListResponse(BaseModel):
    seasons: list[int]


class PlayerSearchResponse(BaseModel):
    total: int
    items: list[BattingStatRead]


class LeaderboardResponse(BaseModel):
    season_year: int
    metric: str
    items: list[BattingStatRead]


class BattingSummaryResponse(BaseModel):
    season_year: int
    team_name: str | None = None
    player_count: int
    team_ab: int
    team_hits: int
    team_hr: int
    team_rbi: int
    team_tb: int
    team_go: int
    team_ao: int
    team_avg: Decimal | None = Field(
        None, description="팀 타율 — sum(H)/sum(AB), PA>0 선수만 합산"
    )
    team_slg: Decimal | None = Field(
        None, description="팀 장타율 — sum(TB)/sum(AB), PA>0 선수만 합산"
    )
    team_xr: Decimal | None = Field(None, description="추정득점 합계")


class CompareResponse(BaseModel):
    season_year: int
    players: list[BattingStatRead]


class TrendPoint(BaseModel):
    season_year: int
    avg: Decimal | None
    hr: int
    rbi: int
    isop: Decimal | None
    xr: Decimal | None
    gpa: Decimal | None
    go_ao: Decimal | None
    bb_k: Decimal | None
    pitches_per_pa: Decimal | None
    slg: Decimal | None = None


class PlayerTrendsResponse(BaseModel):
    player_id: int
    player_name: str
    display_name: str | None = None
    trends: list[TrendPoint]


class PowerScatterResponse(BaseModel):
    season_year: int
    team_filter: str = Field(description="all | {구단명}")
    opponent_team: str | None = Field(
        default=None,
        description="team_filter=all 일 때 상대 구단(기준=삼성)",
    )
    min_pa_preset: str = Field(description="100 | 200 | qualified")
    qualified_pa_by_team: dict[str, int] = Field(
        default_factory=dict,
        description="min_pa_preset=qualified 일 때 구단별 적용 타석 기준",
    )
    items: list[BattingStatRead]