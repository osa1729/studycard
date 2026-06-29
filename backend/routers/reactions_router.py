from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import schemas
import models
from database import get_db
from auth import get_current_user

router = APIRouter(prefix="/reactions", tags=["reactions"])

VALID_STAMPS = {"good", "nice", "love", "wow", "cheer"}


@router.post("/{record_id}", response_model=schemas.ParentReactionOut)
def upsert_reaction(
    record_id: int,
    data: schemas.ParentReactionCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role != "parent":
        raise HTTPException(status_code=403, detail="保護者アカウントのみスタンプを送れます")
    if data.stamp_type not in VALID_STAMPS:
        raise HTTPException(status_code=400, detail=f"スタンプは {VALID_STAMPS} のいずれかにしてください")
    if len(data.message) > 20:
        raise HTTPException(status_code=400, detail="一言は20文字以内にしてください")

    record = db.query(models.StudyRecord).filter(models.StudyRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="記録が見つかりません")

    pairing = (
        db.query(models.Pairing)
        .filter(
            models.Pairing.parent_id == user.id,
            models.Pairing.child_id == record.child_id,
            models.Pairing.status == "active",
        )
        .first()
    )
    if not pairing:
        raise HTTPException(status_code=403, detail="この子どもとペアリングされていません")

    existing = (
        db.query(models.ParentReaction)
        .filter(
            models.ParentReaction.record_id == record_id,
            models.ParentReaction.parent_id == user.id,
        )
        .first()
    )
    if existing:
        existing.stamp_type = data.stamp_type
        existing.message = data.message
        db.commit()
        db.refresh(existing)
        return existing

    reaction = models.ParentReaction(
        record_id=record_id,
        parent_id=user.id,
        stamp_type=data.stamp_type,
        message=data.message,
    )
    db.add(reaction)
    db.commit()
    db.refresh(reaction)
    return reaction
