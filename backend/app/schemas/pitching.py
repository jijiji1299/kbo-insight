from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, computed_field


class PitchingStatRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    season_year: int
    era_rank: int | None = None
    player_id: int
    player_name: str
    display_name: str | None = None
    team_name: str
    era: Decimal | None = None
    games: int
    wins: int
    losses: int
    saves: int
    holds: int
    wpct: Decimal | None = None
    ip: Decimal | None = None
    hits_allowed: int
    hr_allowed: int
    bb: int
    hbp: int
    so: int
    runs_allowed: int
    er: int
    whip: Decimal | None = None
    gs: int
    wgs: int
    wgr: int
    gf: int
    svo: int
    ts: int
    gdp: int
    go: int
    ao: int
    go_ao: Decimal | None = None

    @computed_field  # type: ignore[prop-decorator]
    @property
    def k9(self) -> Decimal | None:
        if self.ip is None or self.ip <= 0:
            return None
        return (Decimal(self.so) * 9 / self.ip).quantize(Decimal("0.01"))

    @computed_field  # type: ignore[prop-decorator]
    @property
    def bb9(self) -> Decimal | None:
        if self.ip is None or self.ip <= 0:
            return None
        return (Decimal(self.bb) * 9 / self.ip).quantize(Decimal("0.01"))

    @computed_field  # type: ignore[prop-decorator]
    @property
    def k_bb(self) -> Decimal | None:
        if self.bb <= 0:
            return None
        return (Decimal(self.so) / Decimal(self.bb)).quantize(Decimal("0.01"))


class PitchingStatListResponse(BaseModel):
    season_year: int
    total: int
    items: list[PitchingStatRead]


class PitchingSeasonListResponse(BaseModel):
    seasons: list[int]


class PitchingLeaderboardResponse(BaseModel):
    season_year: int
    metric: str
    items: list[PitchingStatRead]


class PitchingSummaryResponse(BaseModel):
    season_year: int
    team_name: str | None = None
    player_count: int
    team_ip: Decimal | None = Field(None, description="팀 이닝 합")
    team_so: int
    team_er: int
    team_hr: int
    team_era: Decimal | None = Field(None, description="sum(ER)/sum(IP)*9")
    team_whip: Decimal | None = Field(None, description="(sum(H)+sum(BB))/sum(IP)")


class PitchingCompareResponse(BaseModel):
    season_year: int
    players: list[PitchingStatRead]


class PitchingTrendPoint(BaseModel):
    season_year: int
    era: Decimal | None
    whip: Decimal | None
    so: int
    ip: Decimal | None
    saves: int
    holds: int
    k9: Decimal | None = None
    bb9: Decimal | None = None


class PitchingTrendsResponse(BaseModel):
    player_id: int
    player_name: str
    display_name: str | None = None
    trends: list[PitchingTrendPoint]