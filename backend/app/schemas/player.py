from pydantic import BaseModel, Field


class PlayerCandidate(BaseModel):
    id: int
    player_name: str
    display_name: str | None = None
    team_name: str
    primary_role: str
    label: str = Field(description="선택 UI용 구분 라벨")


class PlayerAmbiguousDetail(BaseModel):
    code: str = "player_ambiguous"
    query: str
    message: str
    candidates: list[PlayerCandidate]