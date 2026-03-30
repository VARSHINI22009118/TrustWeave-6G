# test_db.py — run this once to verify MySQL is connected and tables are created
import sys
sys.path.append(".")

from backend.logging_system.database import test_connection, init_db

if test_connection():
    init_db()