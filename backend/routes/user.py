import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import database, models
from . import auth

router = APIRouter(tags=["user"])

@router.get("/me")
def get_me(
    current_user: models.User = Depends(auth.get_current_user)
):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "is_pro": current_user.is_pro,
        "scans_used": current_user.scans_used,
    }

@router.get("/history")
def get_history(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    scans = (
        db.query(models.ScanHistory)
        .filter(models.ScanHistory.user_id == current_user.id)
        .order_by(models.ScanHistory.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": s.id,
            "filename": s.filename,
            "ats_score": s.ats_score,
            "analysis": json.loads(s.analysis_json),
            "created_at": s.created_at.isoformat() if s.created_at else None,
        }
        for s in scans
    ]
