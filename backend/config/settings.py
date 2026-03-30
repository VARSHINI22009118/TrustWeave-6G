# backend/config/settings.py
# Global settings — loads environment variables and exposes them to the entire application

import os
from dotenv import load_dotenv

# Load .env file from project root
load_dotenv()

# --- Database ---
DB_HOST     = os.getenv("DB_HOST", "localhost")
DB_PORT     = os.getenv("DB_PORT", "3306")
DB_USER     = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "root")
DB_NAME     = os.getenv("DB_NAME", "trustweave_6g")

# Full MySQL connection URL used by SQLAlchemy
DATABASE_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"

# --- API ---
API_HOST = os.getenv("API_HOST", "0.0.0.0")
API_PORT = int(os.getenv("API_PORT", "8000"))

# --- Environment ---
ENV = os.getenv("ENV", "development")
DEBUG = ENV == "development"

# --- Data Paths ---
import pathlib

ROOT_DIR       = pathlib.Path(__file__).resolve().parent.parent  # backend/
DATA_DIR       = ROOT_DIR / "data"
RAW_DIR        = DATA_DIR / "raw"
PROCESSED_DIR  = DATA_DIR / "processed"
FEATURES_DIR   = DATA_DIR / "features"
BASELINE_DIR   = DATA_DIR / "baseline"
MODELS_DIR     = DATA_DIR / "models"
LOGS_DIR       = DATA_DIR / "logs"

# Create directories if they don't exist
for directory in [PROCESSED_DIR, FEATURES_DIR, BASELINE_DIR, MODELS_DIR, LOGS_DIR]:
    directory.mkdir(parents=True, exist_ok=True)