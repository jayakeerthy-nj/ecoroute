"""User authentication and authorization endpoints."""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import User, UserPreference
from app.schemas import UserCreate, UserLogin, UserOut, TokenOut, UserPreferenceOut, UserPreferenceUpdate
from app.core.security import verify_password, get_password_hash, create_access_token, decode_access_token

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    """Dependency that extracts and validates the bearer JWT user."""
    if not token:
        # For local development convenience, fallback to demo user if no bearer is passed
        demo_user = db.query(User).filter(User.email == "traveler@ecoroute.ai").first()
        if demo_user:
            return demo_user
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided."
        )

    user_id_str = decode_access_token(token)
    if not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token."
        )

    try:
        user_id = int(user_id_str)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload.")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account not found.")
    return user


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email is already registered.")

    new_user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        is_admin=False
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Initialize default user preferences
    pref = UserPreference(user_id=new_user.id)
    db.add(pref)
    db.commit()

    token = create_access_token(subject=str(new_user.id))
    return {"access_token": token, "token_type": "bearer", "user": new_user}


DEMO_ACCOUNTS = {
    "admin@ecoroute.in": ("Admin@EcoRoute2026", "EcoRoute System Administrator", True),
    "aarav.sharma@gmail.com": ("AaravEco@2026", "Aarav Sharma", False),
    "traveler@ecoroute.ai": ("Traveler@2026", "Demo Conscious Traveler", False)
}


@router.post("/login", response_model=TokenOut)
def login(login_in: UserLogin, db: Session = Depends(get_db)):
    email_clean = login_in.email.strip().lower()
    user = db.query(User).filter(User.email == email_clean).first()

    # Automatic provisioning & password synchronization for fast demo accounts
    if email_clean in DEMO_ACCOUNTS:
        demo_pass, demo_name, is_admin = DEMO_ACCOUNTS[email_clean]
        if login_in.password == demo_pass:
            if not user:
                user = User(
                    email=email_clean,
                    full_name=demo_name,
                    hashed_password=get_password_hash(demo_pass),
                    is_admin=is_admin
                )
                db.add(user)
                db.commit()
                db.refresh(user)
                pref = UserPreference(user_id=user.id)
                db.add(pref)
                db.commit()
            elif not verify_password(login_in.password, user.hashed_password):
                user.hashed_password = get_password_hash(demo_pass)
                db.commit()
                db.refresh(user)

    if not user or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    token = create_access_token(subject=str(user.id))
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/preferences", response_model=UserPreferenceOut)
def get_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    if not pref:
        pref = UserPreference(user_id=current_user.id)
        db.add(pref)
        db.commit()
        db.refresh(pref)
    return pref


@router.put("/preferences", response_model=UserPreferenceOut)
def update_preferences(
    pref_in: UserPreferenceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    if not pref:
        pref = UserPreference(user_id=current_user.id)
        db.add(pref)

    for field, val in pref_in.model_dump(exclude_unset=True).items():
        setattr(pref, field, val)

    db.commit()
    db.refresh(pref)
    return pref
