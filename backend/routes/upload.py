import json
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import database, models
from ..services import resume_parser, ai_service
from . import auth

router = APIRouter(tags=["resume"])

@router.post("/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    # Check limits
    if not current_user.is_pro and current_user.scans_used >= 3:
        raise HTTPException(
            status_code=403,
            detail="Free limit reached. Upgrade to Pro for unlimited scans."
        )

    # Validate file type
    if not file.filename.lower().endswith(('.pdf', '.docx')):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported.")

    # 1. Extract Text
    try:
        text = await resume_parser.extract_text(file)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read file: {str(e)}")

    if not text or len(text.strip()) < 50:
         raise HTTPException(status_code=400, detail="Could not extract sufficient text from resume.")

    # 2. Analyze with AI
    analysis = await ai_service.analyze_resume(text)
    
    if "error" in analysis:
        raise HTTPException(status_code=500, detail=analysis["error"])

    # 3. Save to scan history
    scan_record = models.ScanHistory(
        user_id=current_user.id,
        filename=file.filename,
        ats_score=analysis.get("ats_score", 0),
        analysis_json=json.dumps(analysis)
    )
    db.add(scan_record)

    # 4. Update Usage
    current_user.scans_used += 1
    db.commit()
    db.refresh(scan_record)

    return {
        "id": scan_record.id,
        "filename": file.filename,
        "scans_used": current_user.scans_used,
        "is_pro": current_user.is_pro,
        "analysis": analysis
    }
