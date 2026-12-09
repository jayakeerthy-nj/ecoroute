"""Database connection and session factory."""
import logging
import socket
from urllib.parse import urlparse
from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.engine import Engine
from app.core.config import settings

logger = logging.getLogger("ecoroute-ai.db")

# Normalize DATABASE_URL (strip accidental `psql '...'` wrapper and convert postgres:// -> postgresql+psycopg2://)
database_url = settings.DATABASE_URL.strip()
if database_url.startswith("psql "):
    database_url = database_url[5:].strip()
database_url = database_url.strip("'\"")
if not database_url or "<redacted>" in database_url:
    if "<redacted>" in database_url:
        logger.warning("DATABASE_URL still contains '<redacted>' placeholder; falling back to local SQLite (ecoroute_dev.db). Replace <redacted> in .env with your real Aiven password to use PostgreSQL.")
    else:
        logger.info("DATABASE_URL is empty; falling back to local SQLite (ecoroute_dev.db).")
    database_url = "sqlite:///./ecoroute_dev.db"
elif database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql+psycopg2://", 1)
elif database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+psycopg2://", 1)

# Create engine
connect_args = {}
if database_url.startswith("sqlite"):
    connect_args["check_same_thread"] = False
else:
    parsed = urlparse(database_url)
    if parsed.hostname:
        try:
            socket.getaddrinfo(parsed.hostname, parsed.port or 5432)
        except socket.gaierror:
            try:
                import dns.resolver
                resolver = dns.resolver.Resolver(configure=False)
                resolver.nameservers = ["8.8.8.8", "1.1.1.1"]
                answers = resolver.resolve(parsed.hostname, "A")
                if answers:
                    connect_args["hostaddr"] = answers[0].to_text()
            except Exception:
                pass

engine = create_engine(
    database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
    echo=False
)

# Enable foreign key support in SQLite
@event.listens_for(Engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    if database_url.startswith("sqlite"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Dependency that provides an active DB session and closes it on exit."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
