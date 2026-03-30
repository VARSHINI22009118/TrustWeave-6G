# backend/logging_system/database.py
# MySQL connection setup using SQLAlchemy
# Creates engine, session factory, and base class for all table models

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from backend.config.settings import DATABASE_URL, DEBUG

# Create the MySQL engine
# pool_pre_ping=True automatically reconnects if connection drops
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    echo=DEBUG  # Prints SQL queries to console in development mode
)

# Session factory — use this to open/close DB sessions
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base class — all table models inherit from this
Base = declarative_base()


def get_db():
    """
    Dependency function for FastAPI routes.
    Opens a DB session, yields it, then closes it automatically.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Creates all tables in MySQL if they don't already exist.
    Call this once on application startup.
    """
    # Import all models so Base knows about them before creating tables
    from backend.logging_system import log_schema  # noqa: F401
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created successfully")


def test_connection():
    """
    Tests if MySQL connection is working.
    Call this during startup to catch credential errors early.
    """
    try:
        with engine.connect() as connection:
            print("✅ MySQL connection successful")
            return True
    except Exception as e:
        print(f"❌ MySQL connection failed: {e}")
        return False