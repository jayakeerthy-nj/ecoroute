"""FastAPI Application Main Entry Point."""
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import logging

from app.core.config import settings
from app.db.session import engine, Base, SessionLocal
from app.db.seed_data import seed_database
from app.api.v1.router import api_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ecoroute-ai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database tables
    logger.info("Initializing database schema...")
    Base.metadata.create_all(bind=engine)
    
    # Idempotent seed database
    logger.info("Seeding demonstration dataset...")
    db = SessionLocal()
    try:
        seed_database(db)
        logger.info("Database seeding complete.")
    finally:
        db.close()
    
    yield
    logger.info("Shutting down EcoRoute AI API...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Defensible, transparent, and biodiversity-sensitive travel planning engine.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development across ports
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global safe error handler (prevents leaking private stack traces)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error processing {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "InternalServerError",
            "message": "An unexpected error occurred while processing the environmental query. Please try again.",
            "path": request.url.path
        }
    )

# Include API v1 routes
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/")
def root():
    return {
        "message": "Welcome to EcoRoute AI API. Visit /docs for OpenAPI specification.",
        "version": settings.APP_VERSION,
        "environment": settings.APP_ENV
    }
