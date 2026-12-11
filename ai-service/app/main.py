from contextlib import asynccontextmanager
import json
import os
from typing import List, Optional
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.models.schemas import (
    AnalyzeResumeRequest,
    AnalyzeResumeResponse,
    JobInput,
    JobMatchResult,
    MatchCandidateRequest,
    MatchJobsRequest,
)
from app.services.matcher import METHODOLOGY_NOTE, compute_job_match, rank_jobs_for_resume
from app.services.nlp_parser import get_nlp, parse_resume
from app.services.pdf_extractor import extract_text_from_pdf

load_dotenv()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    get_nlp()
    yield


app = FastAPI(
    title="SmartHire AI Resume Analysis Service",
    description="NLP & ML microservice for PDF resume parsing, skill extraction, and TF-IDF job matching.",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5000,http://127.0.0.1:5000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials="*" not in allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"status": "ok", "service": "smarthire-ai-service", "health": "/health"}


@app.get("/health")
def health_check():
    nlp = get_nlp()
    return {
        "status": "ok",
        "service": "smarthire-ai-service",
        "spacyPipeline": nlp.pipe_names,
        "methodology": "Skill Taxonomy + spaCy NLP + Scikit-learn TF-IDF Cosine Similarity",
    }


@app.post("/api/ai/analyze-resume-pdf", response_model=AnalyzeResumeResponse)
async def analyze_resume_pdf(
    file: UploadFile = File(...),
    jobs_json: Optional[str] = Form(default="[]"),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    pdf_bytes = await file.read()
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")

    if len(pdf_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="PDF file exceeds 5MB size limit.")

    extracted_text, engine = extract_text_from_pdf(pdf_bytes)
    if len(extracted_text.strip()) < 25:
        raise HTTPException(
            status_code=422,
            detail="Could not extract readable text from the PDF. Please ensure it is a text-based PDF rather than a scanned image.",
        )

    try:
        raw_jobs = json.loads(jobs_json or "[]")
        jobs = [JobInput(**j) for j in raw_jobs]
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid jobs_json payload: {exc}")

    parsed = parse_resume(extracted_text)
    recommended = rank_jobs_for_resume(
        extracted_text,
        parsed["skills"],
        parsed["estimatedYearsExperience"],
        jobs,
    )

    return AnalyzeResumeResponse(
        extractedText=extracted_text,
        skills=parsed["skills"],
        categorizedSkills=parsed["categorizedSkills"],
        education=parsed["education"],
        experience=parsed["experience"],
        certifications=parsed["certifications"],
        estimatedYearsExperience=parsed["estimatedYearsExperience"],
        contactInfo=parsed["contactInfo"],
        resumeQuality=parsed["resumeQuality"],
        recommendedJobs=recommended[:10],
        methodologyNote=METHODOLOGY_NOTE,
        parserEngine=engine,
    )


@app.post("/api/ai/analyze-resume-text", response_model=AnalyzeResumeResponse)
def analyze_resume_text(payload: AnalyzeResumeRequest):
    if not payload.resumeText or len(payload.resumeText.strip()) < 25:
        raise HTTPException(status_code=400, detail="resumeText must contain at least 25 characters.")

    parsed = parse_resume(payload.resumeText)
    recommended = rank_jobs_for_resume(
        payload.resumeText,
        parsed["skills"],
        parsed["estimatedYearsExperience"],
        payload.jobs,
    )

    return AnalyzeResumeResponse(
        extractedText=payload.resumeText,
        skills=parsed["skills"],
        categorizedSkills=parsed["categorizedSkills"],
        education=parsed["education"],
        experience=parsed["experience"],
        certifications=parsed["certifications"],
        estimatedYearsExperience=parsed["estimatedYearsExperience"],
        contactInfo=parsed["contactInfo"],
        resumeQuality=parsed["resumeQuality"],
        recommendedJobs=recommended[:10],
        methodologyNote=METHODOLOGY_NOTE,
        parserEngine="TextInput",
    )


@app.post("/api/ai/match-jobs", response_model=List[JobMatchResult])
def match_jobs(payload: MatchJobsRequest):
    skills = payload.extractedSkills or parse_resume(payload.resumeText)["skills"]
    return rank_jobs_for_resume(
        payload.resumeText,
        skills,
        payload.estimatedYearsExperience,
        payload.jobs,
    )


@app.post("/api/ai/match-candidate", response_model=JobMatchResult)
def match_candidate(payload: MatchCandidateRequest):
    skills = payload.extractedSkills or parse_resume(payload.resumeText)["skills"]
    return compute_job_match(
        payload.resumeText,
        skills,
        payload.estimatedYearsExperience,
        payload.job,
    )
