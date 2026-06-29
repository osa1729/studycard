import json
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import schemas
import models
from database import get_db
from auth import get_current_user
from card_generator import generate_card

router = APIRouter(prefix="/records", tags=["records"])


@router.post("/", response_model=schemas.StudyRecordOut)
def upsert_record(
    data: schemas.StudyRecordCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role != "child":
        raise HTTPException(status_code=403, detail="子どもアカウントのみ記録できます")
    existing = (
        db.query(models.StudyRecord)
        .filter(models.StudyRecord.child_id == user.id, models.StudyRecord.date == data.date)
        .first()
    )
    if existing:
        existing.total_minutes = data.total_minutes
        existing.subjects_json = json.dumps(data.subjects, ensure_ascii=False)
        existing.comment = data.comment
        existing.share_to_parent = data.share_to_parent
        db.commit()
        db.refresh(existing)
        return existing
    record = models.StudyRecord(
        child_id=user.id,
        date=data.date,
        total_minutes=data.total_minutes,
        subjects_json=json.dumps(data.subjects, ensure_ascii=False),
        comment=data.comment,
        share_to_parent=data.share_to_parent,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/my", response_model=list[schemas.StudyRecordOut])
def get_my_records(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role != "child":
        raise HTTPException(status_code=403, detail="子どもアカウントのみアクセスできます")
    return (
        db.query(models.StudyRecord)
        .filter(models.StudyRecord.child_id == user.id)
        .order_by(models.StudyRecord.date.desc())
        .all()
    )


@router.get("/child/{child_id}", response_model=list[schemas.StudyRecordOut])
def get_child_records(
    child_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role != "parent":
        raise HTTPException(status_code=403, detail="保護者アカウントのみアクセスできます")
    pairing = (
        db.query(models.Pairing)
        .filter(
            models.Pairing.parent_id == user.id,
            models.Pairing.child_id == child_id,
            models.Pairing.status == "active",
        )
        .first()
    )
    if not pairing:
        raise HTTPException(status_code=403, detail="この子どもとペアリングされていません")
    return (
        db.query(models.StudyRecord)
        .filter(
            models.StudyRecord.child_id == child_id,
            models.StudyRecord.share_to_parent == True,
        )
        .order_by(models.StudyRecord.date.desc())
        .all()
    )


@router.get("/{record_id}/card")
def download_card(
    record_id: int,
    style: str = Query(default="simple", pattern="^(simple|detail)$"),
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    record = db.query(models.StudyRecord).filter(models.StudyRecord.id == record_id).first()
    if not record or record.child_id != user.id:
        raise HTTPException(status_code=404, detail="記録が見つかりません")
    path = generate_card(record, user.username, style=style)
    return FileResponse(path, media_type="image/png", filename=f"studycard_{record.date}.png")
