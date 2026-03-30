# backend/api/app.py
# FastAPI application initialization
# Registers all routes and starts the server

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.api.routes import router
from backend.api.ai_routes import router as ai_router   # ✅ NEW (AI route)
from backend.models.model_registry import registry
from backend.config.settings import API_HOST, API_PORT, DEBUG

# Initialize FastAPI app
app = FastAPI(
    title="TrustWeave-6G API",
    description="Explainable AI Security Framework for 6G Networks",
    version="1.0.0",
    debug=DEBUG
)

# CORS — allows frontend (Streamlit / React) to call backend API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register existing routes
app.include_router(router)

# ✅ NEW — Register AI routes (Gemini integration)
app.include_router(ai_router)


@app.on_event("startup")
async def startup_event():
    """
    Runs when API server starts.
    Initializes all models so they are ready for requests.
    """
    print("\n" + "="*50)
    print("TRUSTWEAVE-6G API STARTING")
    print("="*50)
    registry.initialize()
    print("\n✅ API ready — all models loaded")


@app.get("/")
def root():
    """Root endpoint — confirms API is live."""
    return {
        "message": "TrustWeave-6G API is running",
        "docs":    "/docs",
        "health":  "/api/health"
    }


# Run directly with python backend/api/app.py
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend.api.app:app",
        host=API_HOST,
        port=API_PORT,
        reload=DEBUG
    )