from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import models
from .database.database import engine

# Create tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="ResumeAI API")

# CORS Setup
origins = [
    "http://localhost",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:5501",
    "http://127.0.0.1:5501",
    "*",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from .routes import auth, upload, payment, user

app.include_router(auth.router)
app.include_router(upload.router)
app.include_router(payment.router)
app.include_router(user.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to ResumeAI API"}
