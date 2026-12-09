"""Administrative review endpoints for authorized moderators."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import LocalBusiness, ImpactAction, User
from app.schemas import LocalBusinessOut, ImpactActionOut
from app.api.v1.endpoints.auth import get_current_user

router = APIRouter()


def require_admin_user(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges required to access this endpoint."
        )
    return current_user


@router.get("/unverified-businesses", response_model=List[LocalBusinessOut])
def get_pending_businesses(
    admin: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    return db.query(LocalBusiness).filter(
        LocalBusiness.verification_status.in_(["Unverified submission", "Evidence submitted"])
    ).all()


@router.post("/businesses/{business_id}/verify", response_model=LocalBusinessOut)
def verify_business(
    business_id: int,
    verified_tier: str = "Partner verified",  # "Partner verified" or "Official certification verified"
    admin: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    biz = db.query(LocalBusiness).filter(LocalBusiness.id == business_id).first()
    if not biz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Business not found.")

    biz.verification_status = verified_tier
    
    # Recalculate local benefit score with new verification tier
    from app.services.verification_service import VerificationService
    has_ownership = bool(biz.local_ownership_evidence)
    practices_count = len(biz.sustainability_practices or [])
    score, breakdown = VerificationService.calculate_local_benefit_score(
        has_ownership, practices_count, verified_tier
    )
    biz.local_benefit_score = score
    biz.score_breakdown_json = breakdown

    db.commit()
    db.refresh(biz)
    return biz


@router.post("/impact-actions/{action_id}/approve", response_model=ImpactActionOut)
def approve_impact_action(
    action_id: int,
    admin: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    action = db.query(ImpactAction).filter(ImpactAction.id == action_id).first()
    if not action:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Action not found.")

    action.verification_status = "Partner verified"
    action.source_method = f"Approved by Administrator ({admin.email})"
    db.commit()
    db.refresh(action)
    return action
