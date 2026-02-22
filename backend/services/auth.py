from fastapi import Security, HTTPException, status
from fastapi.security.api_key import APIKeyHeader
from slowapi import Limiter
from slowapi.util import get_remote_address
from config import settings

API_KEY_NAME = "Authorization"
api_key_header = APIKeyHeader(name=API_KEY_NAME, auto_error=False)

# Rate Limiter based on Client IP Address
limiter = Limiter(key_func=get_remote_address)

async def get_api_key(api_key_header: str = Security(api_key_header)):
    """
    Validates the bearer token passed in the Authorization header.
    Expects format: 'Bearer botnet-secret-token'
    """
    if not api_key_header:
        # For development ease, we allow bypass if token isn't provided, 
        # but in strict production this should raise 401.
        return None
        
    token = api_key_header.replace("Bearer ", "").strip()
    if token == settings.API_TOKEN:
        return token
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Could not validate API credentials"
        )
