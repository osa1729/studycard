import secrets
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import schemas
import models
from database import get_db
from auth import get_current_user

router = APIRouter(prefix="/pairings", tags=["pairings"])


@router.post("/invite", response_model=schemas.InviteCodeOut)
def create_invite(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role != "child":
        raise HTTPException(status_code=403, detail="子どもアカウントのみ招待コードを発行できます")
    active = (
        db.query(models.Pairing)
        .filter(models.Pairing.child_id == user.id, models.Pairing.status == "active")
        .first()
    )
    if active:
        raise HTTPException(status_code=400, detail="すでにペアリング済みです")

    code = secrets.token_hex(3).upper()  # 6文字の大文字英数字
    expires = datetime.utcnow() + timedelta(hours=24)

    pairing = (
        db.query(models.Pairing)
        .filter(models.Pairing.child_id == user.id, models.Pairing.status != "active")
        .first()
    )
    if pairing:
        pairing.invite_code = code
        pairing.invite_expires_at = expires
        pairing.status = "pending"
        pairing.parent_id = None
    else:
        pairing = models.Pairing(
            child_id=user.id,
            invite_code=code,
            invite_expires_at=expires,
            status="pending",
        )
        db.add(pairing)
    db.commit()
    return {"invite_code": code, "expires_at": expires}


@router.post("/join/{code}")
def join_with_code(
    code: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role != "parent":
        raise HTTPException(status_code=403, detail="保護者アカウントのみコードを使えます")
    pairing = (
        db.query(models.Pairing)
        .filter(models.Pairing.invite_code == code.upper(), models.Pairing.status == "pending")
        .first()
    )
    if not pairing:
        raise HTTPException(status_code=404, detail="コードが正しくないか、すでに使用済みです")
    if pairing.invite_expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="コードの有効期限が切れています")
    pairing.parent_id = user.id
    pairing.status = "waiting_approval"
    db.commit()
    child = db.query(models.User).filter(models.User.id == pairing.child_id).first()
    return {"message": f"{child.username}さんに承認を依頼しました"}


@router.post("/approve")
def approve_pairing(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role != "child":
        raise HTTPException(status_code=403, detail="子どもアカウントのみ承認できます")
    pairing = (
        db.query(models.Pairing)
        .filter(models.Pairing.child_id == user.id, models.Pairing.status == "waiting_approval")
        .first()
    )
    if not pairing:
        raise HTTPException(status_code=404, detail="承認待ちのペアリングがありません")
    pairing.status = "active"
    db.commit()
    return {"message": "ペアリングが完了しました"}


@router.get("/status", response_model=schemas.PairingStatus)
def get_status(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if user.role == "child":
        pairing = (
            db.query(models.Pairing)
            .filter(models.Pairing.child_id == user.id)
            .order_by(models.Pairing.created_at.desc())
            .first()
        )
    else:
        pairing = (
            db.query(models.Pairing)
            .filter(models.Pairing.parent_id == user.id, models.Pairing.status == "active")
            .first()
        )
    if not pairing:
        return schemas.PairingStatus(status="none")

    result = schemas.PairingStatus(status=pairing.status)
    if pairing.child_id:
        child = db.query(models.User).filter(models.User.id == pairing.child_id).first()
        result.child_username = child.username if child else None
        result.child_id = pairing.child_id
    if pairing.parent_id:
        parent = db.query(models.User).filter(models.User.id == pairing.parent_id).first()
        result.parent_username = parent.username if parent else None
    return result
