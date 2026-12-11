import pymupdf
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _create_sample_pdf_bytes(text: str) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    y = 50
    for line in text.splitlines():
        page.insert_text((50, y), line, fontsize=11)
        y += 16
    return doc.tobytes()


SAMPLE_RESUME = """
Aarav Mehta
aarav.mehta@example.com | +91 9876543210 | linkedin.com/in/aaravmehta | github.com/aaravmehta

PROFESSIONAL SUMMARY
Full Stack Developer with 2+ years of experience building scalable React, Node.js, and MongoDB applications.

TECHNICAL SKILLS
React, JavaScript, TypeScript, Node.js, Express.js, MongoDB, Mongoose, Tailwind CSS, REST API, Git, JWT

WORK EXPERIENCE
Full Stack Developer | CloudNine Tech | Jan 2024 - Present
- Built RESTful APIs in Node.js and Express.js serving 50,000+ monthly active users
- Optimized MongoDB aggregation queries reducing response latency by 35%

Software Engineer Intern | PixelCraft | Jun 2023 - Dec 2023
- Developed reusable React and Tailwind CSS dashboard components

EDUCATION
B.Tech in Computer Science and Engineering, Gujarat Technological University, 2020 - 2024

CERTIFICATIONS
Meta Front-End Developer Certificate
MongoDB Certified Developer Associate
"""

SAMPLE_JOBS = [
    {
        "jobId": "job-1",
        "title": "Full Stack Developer",
        "company": "TechNova",
        "category": "Software Engineering",
        "description": "Build modern web apps using React, Node.js, Express, MongoDB, Docker, and AWS.",
        "requirements": ["2+ years experience with React and Node.js", "Experience deploying with Docker and AWS"],
        "skills": ["React", "JavaScript", "Node.js", "MongoDB", "Docker", "AWS"],
        "experienceMin": 2,
    },
    {
        "jobId": "job-2",
        "title": "Data Scientist",
        "company": "InsightAI",
        "category": "Data Science",
        "description": "Train ML and NLP pipelines using Python, Scikit-learn, TensorFlow, and PyTorch.",
        "requirements": ["Strong Python and Machine Learning background"],
        "skills": ["Python", "Machine Learning", "Scikit-learn", "TensorFlow", "PyTorch"],
        "experienceMin": 2,
    },
]


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_analyze_resume_pdf_and_matching():
    pdf_bytes = _create_sample_pdf_bytes(SAMPLE_RESUME)
    import json

    res = client.post(
        "/api/ai/analyze-resume-pdf",
        files={"file": ("aarav_resume.pdf", pdf_bytes, "application/pdf")},
        data={"jobs_json": json.dumps(SAMPLE_JOBS)},
    )
    assert res.status_code == 200
    data = res.json()

    assert "React" in data["skills"]
    assert "JavaScript" in data["skills"]
    assert "Node.js" in data["skills"]
    assert "MongoDB" in data["skills"]
    assert len(data["education"]) >= 1
    assert len(data["experience"]) >= 1
    assert len(data["certifications"]) >= 1
    assert data["estimatedYearsExperience"] >= 2.0

    # First recommended job should be Full Stack Developer over Data Scientist
    top_match = data["recommendedJobs"][0]
    assert top_match["jobId"] == "job-1"
    assert top_match["matchScore"] > data["recommendedJobs"][1]["matchScore"]
    assert "Docker" in top_match["missingSkills"]
    assert "AWS" in top_match["missingSkills"]
    assert top_match["recommendation"] in {"Strong Match", "Good Match"}
