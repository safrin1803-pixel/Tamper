from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import secrets

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    username: str
    password: str
    role: Optional[str] = "Legal Metrology Officer"


class UserResponse(BaseModel):
    id: str
    username: str
    name: str
    role: str
    badge_number: str
    token: str


VALID_USERS = {
    "admin@metrology.gov.in": {
        "password": "admin123",
        "name": "Rajesh Sharma",
        "role": "Senior Legal Metrology Officer",
        "badge_number": "LMO-TN-2026-88",
    },
    "officer": {
        "password": "admin",
        "name": "Metrology Admin",
        "role": "Legal Metrology Officer",
        "badge_number": "LMO-2026-01",
    },
}


@router.post("/login", response_model=UserResponse)
def login(req: LoginRequest):
    user = VALID_USERS.get(req.username.strip().lower())
    if not user or user["password"] != req.password:
        raise HTTPException(
            status_code=401,
            detail="Invalid Government Credentials or Officer Password",
        )

    return {
        "id": "USR-9001",
        "username": req.username.strip(),
        "name": user["name"],
        "role": user["role"],
        "badge_number": user["badge_number"],
        "token": f"tw-session-{secrets.token_hex(16)}",
    }


@router.post("/logout")
def logout():
    return {"message": "Logged out successfully"}
