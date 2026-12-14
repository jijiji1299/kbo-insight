from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "KBO Insight"
    debug: bool = False
    database_url: str = "postgresql://postgres:postgres@localhost:5432/kbo_insight"
    data_csv_path: str = "../data/samsung_batting_stats_full_2024_2026.csv"
    pitching_csv_path: str = "../data/samsung_pitching_stats_2024_2026.csv"
    player_homonyms_path: str = "../data/player_homonyms.yaml"
    player_transfers_path: str = "../data/player_transfers.yaml"
    player_canonical_roles_path: str = "../data/player_canonical_roles.yaml"
    import_team_names: str = "삼성,기아,KT"


@lru_cache
def get_settings() -> Settings:
    return Settings()