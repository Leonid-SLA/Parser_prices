from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    db_url: str = "sqlite+aiosqlite:///./dev.db"
    
    class Config:
        env_file = ".env"

settings = Settings()
