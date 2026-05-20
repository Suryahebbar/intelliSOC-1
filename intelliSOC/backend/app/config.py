import os
from pydantic_settings import BaseSettings
from pathlib import Path

# Find the root .env file
ROOT_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = ROOT_DIR / ".env"

class Settings(BaseSettings):
    # App Settings
    APP_NAME: str = "IntelliSOC"
    VERSION: str = "2.0.0"
    DEBUG: bool = True
    
    # Operation Mode: 'simulation' or 'real-time'
    MODE: str = os.getenv("MODE", "real-time")
    
    # MongoDB Settings
    MONGO_URL: str = os.getenv("MONGO_URL", "mongodb://localhost:27017")
    DATABASE_NAME: str = "intellisoc"
    
    # Messaging Settings
    USE_REDIS: bool = os.getenv("USE_REDIS", "false").lower() == "true"
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379")
    
    # WebSocket Settings (Frontend reference)
    WS_URL: str = os.getenv("WS_URL", "ws://localhost:8000")

    class Config:
        env_file = str(ENV_FILE)
        extra = "ignore"

settings = Settings()
