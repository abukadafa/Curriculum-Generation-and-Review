"""
Central configuration for the Curriculum AI platform.
All values are overridable via environment variables (see .env.example).
"""
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # --- Core service ---
    APP_NAME: str = "Curriculum AI Platform"
    ENVIRONMENT: str = "development"

    # --- Database ---
    DATABASE_URL: str = "postgresql://curriculum:curriculum@postgres:5432/curriculum_ai"

    # --- Auth ---
    JWT_SECRET: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 8

    # --- Vector store (Qdrant) ---
    QDRANT_HOST: str = "qdrant"
    QDRANT_PORT: int = 6333
    QDRANT_COLLECTION: str = "curriculum_standards"

    # --- Embeddings ---
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    EMBEDDING_DIM: int = 384

    # --- LLM provider ---
    # The platform is written against the Anthropic Messages API by default.
    # Swap ANTHROPIC_API_KEY for another provider's key and adjust app/llm.py
    # if a different foundation model is preferred.
    ANTHROPIC_API_KEY: str = ""
    LLM_MODEL: str = "claude-sonnet-4-6"
    LLM_MAX_TOKENS: int = 4096

    # --- Retrieval ---
    RAG_TOP_K: int = 6

    class Config:
        env_file = ".env"


settings = Settings()
