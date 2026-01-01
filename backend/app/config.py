from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # MinIO Configuration
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin"
    minio_secure: bool = False
    minio_bucket_name: str = "documents"
    
    # Database Configuration
    database_url: str = "sqlite:///./edms.db"  # Relative to backend directory
    
    # Application Configuration
    secret_key: str = "your-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # Server Configuration
    host: str = "0.0.0.0"
    port: int = 8000
    
    # OCR Configuration
    tesseract_cmd: Optional[str] = None  # Path to tesseract.exe (Windows) or tesseract (Linux/Mac)
    tesseract_data_prefix: Optional[str] = None  # Path to tessdata directory
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()

