"""Proof-of-Impact Travel Passport endpoints."""
from typing import List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import ImpactAction, VerificationToken, User
from app.schemas import ImpactActionCreate, ImpactActionOut, TokenVerifyRequest
from app.api.v1.endpoints.auth import get_current_user
from app.services.verification_service import VerificationService

router = APIRouter()


@router.get("/actions", response_model=List[ImpactActionOut])
def list_impact_actions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns recorded impact passport actions for the current user."""
    return db.query(ImpactAction).filter(ImpactAction.user_id == current_user.id).order_by(ImpactAction.date.desc()).all()


@router.post("/actions", response_model=ImpactActionOut, status_code=status.HTTP_201_CREATED)
def record_impact_action(
    act_in: ImpactActionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Records a travel impact action.
    RULE: Never treats an unverified action as verified!
    Starts as 'Self-reported' unless a valid partner verification token is supplied.
    """
    metrics = VerificationService.get_action_metrics(act_in.action_type)
    
    verification_status = "Self-reported"
    source_method = "Direct User Entry"
    verified_at = None

    # Check if a single-use token was submitted
    if act_in.verification_token:
        token_rec = db.query(VerificationToken).filter(
            VerificationToken.token == act_in.verification_token,
            VerificationToken.is_used == False,
            VerificationToken.expires_at > datetime.now(timezone.utc)
        ).first()

        if token_rec:
            verification_status = "Partner verified"
            source_method = f"Verified Partner Check-in ({token_rec.partner_id})"
            verified_at = datetime.now(timezone.utc)
            token_rec.is_used = True
            db.commit()

    action = ImpactAction(
        user_id=current_user.id,
        trip_id=act_in.trip_id,
        action_type=act_in.action_type,
        title=act_in.title,
        description=act_in.description,
        verification_status=verification_status,
        evidence_reference=act_in.evidence_reference,
        estimated_co2_avoided_kg=metrics["estimated_co2_avoided_kg"],
        participation_points=metrics["points"],
        verification_token=act_in.verification_token,
        verified_at=verified_at,
        source_method=source_method
    )
    db.add(action)
    db.commit()
    db.refresh(action)
    return action


@router.post("/actions/{action_id}/evidence", response_model=ImpactActionOut)
def submit_evidence(
    action_id: int,
    evidence_ref: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    action = db.query(ImpactAction).filter(ImpactAction.id == action_id).first()
    if not action:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Action record not found.")

    if action.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    action.evidence_reference = evidence_ref
    action.verification_status = "Evidence submitted"
    db.commit()
    db.refresh(action)
    return action


@router.post("/token/generate")
def generate_partner_token(
    partner_id: str = "kudremukh-organic-homestay",
    action_type: str = "verified_homestay_stay",
    db: Session = Depends(get_db)
):
    """
    Generates an unpredictable, time-limited verification token for QR code display at partner locations.
    """
    token_data = VerificationService.create_partner_verification_token(partner_id, action_type)
    
    expires_dt = datetime.fromisoformat(token_data["expires_at"])
    token_rec = VerificationToken(
        token=token_data["token"],
        partner_id=token_data["partner_id"],
        action_type=token_data["action_type"],
        points=token_data["points"],
        is_used=False,
        expires_at=expires_dt
    )
    db.add(token_rec)
    db.commit()

    return token_data
