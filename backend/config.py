from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DB_HOST: str = "localhost"
    DB_USER: str = "root"
    DB_PASSWORD: str = "1234"
    DB_NAME: str = "botnet_detection"
    API_TOKEN: str = "botnet-secret-token"
    
    # Connection Pooling limits to protect DB from overload during high-volume botnet traffic simulation
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 10

    class Config:
        env_file = ".env"

settings = Settings()
