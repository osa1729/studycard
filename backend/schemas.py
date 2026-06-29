from pydantic import BaseModel
from typing import Optional, Dict
from datetime import datetime


class UserCreate(BaseModel):
    username: str
    password: str
    role: str  # 'child' or 'parent'


class UserLogin(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    role: str


class ParentReactionOut(BaseModel):
    id: int
    stamp_type: str
    message: str
    created_at: datetime

    class Config:
        from_attributes = True


class StudyRecordCreate(BaseModel):
    date: str
    total_minutes: int
    subjects: Dict[str, int] = {}
    comment: str = ""
    share_to_parent: bool = True


class StudyRecordOut(BaseModel):
    id: int
    date: str
    total_minutes: int
    subjects_json: str
    comment: str
    share_to_parent: bool
    created_at: datetime
    reactions: list[ParentReactionOut] = []

    class Config:
        from_attributes = True


class ParentReactionCreate(BaseModel):
    stamp_type: str
    message: str = ""


class InviteCodeOut(BaseModel):
    invite_code: str
    expires_at: datetime


class PairingStatus(BaseModel):
    status: str
    child_username: Optional[str] = None
    parent_username: Optional[str] = None
    child_id: Optional[int] = None
