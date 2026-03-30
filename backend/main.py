# backend/main.py
# Main entry point — starts the TrustWeave-6G backend API server

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import uvicorn
from backend.config.settings import API_HOST, API_PORT, DEBUG

if __name__ == "__main__":
    print("Starting TrustWeave-6G Backend...")
    uvicorn.run(
        "backend.api.app:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )