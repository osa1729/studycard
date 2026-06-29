from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False)  # 'child' or 'parent'
    created_at = Column(DateTime, default=datetime.utcnow)

    records = relationship("StudyRecord", back_populates="child", foreign_keys="StudyRecord.child_id")
    child_pairings = relationship("Pairing", back_populates="child", foreign_keys="Pairing.child_id")
    parent_pairings = relationship("Pairing", back_populates="parent", foreign_keys="Pairing.parent_id")


class Pairing(Base):
    __tablename__ = "pairings"
    id = Column(Integer, primary_key=True, index=True)
    child_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    parent_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    invite_code = Column(String, unique=True, nullable=True)
    invite_expires_at = Column(DateTime, nullable=True)
    # status: 'pending' → 'waiting_approval' → 'active'
    status = Column(String, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)

    child = relationship("User", back_populates="child_pairings", foreign_keys=[child_id])
    parent = relationship("User", back_populates="parent_pairings", foreign_keys=[parent_id])


class StudyRecord(Base):
    __tablename__ = "study_records"
    id = Column(Integer, primary_key=True, index=True)
    child_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(String, nullable=False)  # YYYY-MM-DD
    total_minutes = Column(Integer, nullable=False)
    subjects_json = Column(Text, default="{}")
    comment = Column(String(100), default="")
    share_to_parent = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    child = relationship("User", back_populates="records")
    reactions = relationship("ParentReaction", back_populates="record")


class ParentReaction(Base):
    __tablename__ = "parent_reactions"
    id = Column(Integer, primary_key=True, index=True)
    record_id = Column(Integer, ForeignKey("study_records.id"), nullable=False)
    parent_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    stamp_type = Column(String, nullable=False)  # good / nice / love / wow / cheer
    message = Column(String(20), default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    record = relationship("StudyRecord", back_populates="reactions")
