from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    db_url: str = "sqlite+aiosqlite:///./dev.db"
    ozon_client_id: str = ""
    ozon_api_key: str = ""

    class Config:
        env_file = ".env"

settings = Settings()
