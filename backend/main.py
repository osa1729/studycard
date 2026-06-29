from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import auth_router, records_router, pairings_router, reactions_router
import models  # noqa: F401 — needed to register models before create_all

Base.metadata.create_all(bind=engine)

app = FastAPI(title="StudyCard API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(records_router.router)
app.include_router(pairings_router.router)
app.include_router(reactions_router.router)


@app.get("/")
def root():
    return {"status": "ok", "app": "StudyCard API"}
