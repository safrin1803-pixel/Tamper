from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from backend.routes import devices, alerts, events, system, auth

app = FastAPI(
    title="TRUSTWEIGH Backend API",
    description="Trust Evaluation & Tamper Detection System REST Service for Legal Metrology Instruments",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router)
app.include_router(devices.router)
app.include_router(alerts.router)
app.include_router(events.router)
app.include_router(system.router)

@app.get("/")
def root():
    return {
        "project": "TRUSTWEIGH",
        "subtitle": "Trust Evaluation & Tamper Detection System",
        "status": "Online",
        "docs": "/docs"
    }

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
