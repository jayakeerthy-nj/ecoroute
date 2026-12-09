"""Verification and Proof-of-Impact Passport Service.

Conforms to Section 8 & 9:
- Local Business verification states:
  * Unverified submission
  * Evidence submitted
  * Partner verified
  * Official certification verified
- Evidence-based local benefit score: ONLY computed when minimum required fields exist.
  Exposes score breakdown and missing evidence. Never invents an arbitrary score.
- Impact actions:
  * Self-reported
  * Evidence submitted
  * Partner verified
  * Rejected
- Secure, unpredictable, single-use QR verification token generation and redemption.
- Points: transparent participation gamification; NEVER equated to literal carbon offsets or trees planted.
"""
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timezone, timedelta
from app.core.security import generate_qr_verification_token


# Action impact mappings (only when valid calculation exists!)
ACTION_METRICS = {
    "public_transport_journey": {
        "points": 25,
        "estimated_co2_avoided_kg": 4.5,
        "calculation_basis": "Replacing 50 km solo car travel with electric rail transit (DEFRA / CEA baseline)"
    },
    "reusable_bottle_refill": {
        "points": 10,
        "estimated_co2_avoided_kg": 0.08,
        "calculation_basis": "Avoided single-use 1L PET bottle embodied carbon (0.082 kg CO2e / bottle)"
    },
    "conservation_activity": {
        "points": 50,
        "estimated_co2_avoided_kg": None,  # Rule: No defensible calculation; do not invent one!
        "calculation_basis": "Ecological stewardship action (biodiversity cleanup/planting). Direct kg CO2e not claimed without certified carbon registry."
    },
    "verified_homestay_stay": {
        "points": 35,
        "estimated_co2_avoided_kg": None,
        "calculation_basis": "Direct local community economic retention. Direct CO2 offset not claimed."
    },
    "waste_free_commitment": {
        "points": 15,
        "estimated_co2_avoided_kg": 0.25,
        "calculation_basis": "Zero single-use packaging & trail litter prevention commitment."
    }
}


class VerificationService:
    """Service handling responsible business scoring, token issuance, and passport verification."""

    @classmethod
    def calculate_local_benefit_score(
        cls,
        has_local_ownership_evidence: bool,
        sustainability_practices_count: int,
        verification_status: str,
        is_community_coop: bool = False
    ) -> Tuple[Optional[float], Optional[Dict[str, Any]]]:
        """
        Calculates evidence-based local benefit score (0.0 to 1.0).
        RULE: If fields or evidence are insufficient, returns (None, missing_info_dict).
        Never assigns an invented score to unverified submissions without evidence.
        """
        if verification_status == "Unverified submission" and not has_local_ownership_evidence and sustainability_practices_count == 0:
            return None, {
                "status": "Insufficient data to compute defensible score",
                "missing_evidence": [
                    "Local ownership verification (GST / panchayat registration / resident declaration)",
                    "Documented sustainability practices",
                    "Third-party or partner audit"
                ],
                "score_assigned": False
            }

        # Breakdown weights
        pts_ownership = 0.40 if has_local_ownership_evidence else 0.0
        pts_practices = min(0.35, sustainability_practices_count * 0.12)
        
        status_points = {
            "Unverified submission": 0.05,
            "Evidence submitted": 0.15,
            "Partner verified": 0.25,
            "Official certification verified": 0.35
        }.get(verification_status, 0.05)

        total_score = round(min(1.0, pts_ownership + pts_practices + status_points), 2)

        breakdown = {
            "total_score": total_score,
            "score_percentage": int(total_score * 100),
            "components": {
                "local_ownership_evidence": {
                    "points": pts_ownership,
                    "max": 0.40,
                    "verified": has_local_ownership_evidence
                },
                "sustainability_practices": {
                    "points": round(pts_practices, 2),
                    "max": 0.35,
                    "count": sustainability_practices_count
                },
                "audit_verification_status": {
                    "points": status_points,
                    "max": 0.35,
                    "tier": verification_status
                }
            },
            "score_assigned": True
        }
        return total_score, breakdown

    @classmethod
    def create_partner_verification_token(
        cls,
        partner_id: str,
        action_type: str,
        validity_hours: int = 24
    ) -> Dict[str, Any]:
        """
        Generates a secure, cryptographically unpredictable, time-limited verification token.
        """
        token_str = generate_qr_verification_token()
        expires = datetime.now(timezone.utc) + timedelta(hours=validity_hours)
        action_spec = ACTION_METRICS.get(action_type, {"points": 10, "estimated_co2_avoided_kg": None})

        return {
            "token": token_str,
            "partner_id": partner_id,
            "action_type": action_type,
            "points": action_spec["points"],
            "expires_at": expires.isoformat(),
            "qr_display_payload": f"ecoroute://verify?token={token_str}&partner={partner_id}"
        }

    @classmethod
    def get_action_metrics(cls, action_type: str) -> Dict[str, Any]:
        return ACTION_METRICS.get(action_type, {
            "points": 10,
            "estimated_co2_avoided_kg": None,
            "calculation_basis": "Unclassified responsible action"
        })
