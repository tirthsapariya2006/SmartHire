from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class JobInput(BaseModel):
    jobId: str
    title: str
    company: Optional[str] = ""
    category: Optional[str] = ""
    description: str = ""
    requirements: List[str] = Field(default_factory=list)
    skills: List[str] = Field(default_factory=list)
    experienceMin: int = 0
    experienceMax: Optional[int] = None
    location: Optional[str] = ""
    jobType: Optional[str] = ""


class AnalyzeResumeRequest(BaseModel):
    resumeText: Optional[str] = None
    jobs: List[JobInput] = Field(default_factory=list)


class MatchCandidateRequest(BaseModel):
    resumeText: str
    extractedSkills: List[str] = Field(default_factory=list)
    estimatedYearsExperience: float = 0.0
    job: JobInput


class MatchJobsRequest(BaseModel):
    resumeText: str
    extractedSkills: List[str] = Field(default_factory=list)
    estimatedYearsExperience: float = 0.0
    jobs: List[JobInput] = Field(default_factory=list)


class EducationEntry(BaseModel):
    degree: str
    institution: str = ""
    year: str = ""
    raw: str = ""


class ExperienceEntry(BaseModel):
    title: str
    company: str = ""
    duration: str = ""
    highlights: List[str] = Field(default_factory=list)


class JobMatchResult(BaseModel):
    jobId: str
    title: str
    company: str = ""
    matchScore: int
    skillScore: int
    tfidfScore: int
    experienceScore: int
    matchedSkills: List[str]
    missingSkills: List[str]
    recommendation: str
    explanation: str


class ResumeQuality(BaseModel):
    score: int
    wordCount: int
    sectionsDetected: List[str]
    suggestions: List[str]


class AnalyzeResumeResponse(BaseModel):
    extractedText: str
    skills: List[str]
    categorizedSkills: Dict[str, List[str]]
    education: List[EducationEntry]
    experience: List[ExperienceEntry]
    certifications: List[str]
    estimatedYearsExperience: float
    contactInfo: Dict[str, Optional[str]]
    resumeQuality: ResumeQuality
    recommendedJobs: List[JobMatchResult]
    methodologyNote: str
    parserEngine: str
