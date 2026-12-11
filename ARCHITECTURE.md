# SmartHire – System Architecture & Design

## 1. High-Level Architecture

SmartHire follows a decoupled 3-tier microservices-inspired architecture:

```
┌───────────────────────────┐      REST / JSON (Axios + JWT)      ┌──────────────────────────────┐
│  Frontend (React + Vite)  │ ◄─────────────────────────────────► │  Backend API (Node/Express)  │
│  - Tailwind CSS SaaS UI   │                                     │  - JWT & Role-Based Auth     │
│  - Job Seeker / Recruiter │                                     │  - Multer PDF Uploads        │
│    / Admin Dashboards     │                                     │  - Mongoose ODM              │
│  - Recharts Analytics     │                                     └──────────┬───────────────────┘
└───────────────────────────┘                                                │
                                                                             ├──► MongoDB Atlas (Mongoose)
                                                                             │
                                    HTTP / Multipart & JSON                  │
                                    ◄────────────────────────────────────────┘
                                    ┌────────────────────────────────────────┐
                                    │   AI Service (Python + FastAPI)        │
                                    │   - PyMuPDF + pdfplumber PDF Parser    │
                                    │   - spaCy NLP Entity & Section Parser  │
                                    │   - Scikit-learn TF-IDF Cosine Matcher │
                                    └────────────────────────────────────────┘
```

## 2. Independent Project Modules

- `frontend/`: React 18 + Vite + Tailwind CSS + React Router DOM + Axios + Lucide React + Recharts.
- `backend/`: Node.js + Express.js + Mongoose + JWT + bcryptjs + Multer + express-validator.
- `ai-service/`: Python + FastAPI + Uvicorn + PyMuPDF + pdfplumber + spaCy + Scikit-learn.

## 3. Role-Based Access Control (RBAC)

- **jobseeker**: Browse/search/filter jobs, save jobs, upload PDF resumes, run AI resume analysis, apply to jobs, track application status, receive notifications.
- **recruiter**: Manage company profile, create/edit/delete job postings, view applicants with AI match scores and missing skills, shortlist/reject/update application status, view recruitment analytics.
- **admin**: Platform-wide dashboard metrics, manage users & recruiters (activate/suspend/verify), moderate/remove job postings, monitor system activity & platform analytics.

## 4. AI Resume Analysis & Matching Methodology

1. **PDF Extraction**: Primary extraction via PyMuPDF (`fitz`) with `pdfplumber` fallback for complex multi-column or table layouts.
2. **NLP & Structural Parsing**:
   - spaCy (`en_core_web_sm` / rule-based `EntityRuler` + fallback NLP pipeline) extracts organization names, dates, educational degrees, certifications, and section boundaries (`Summary`, `Skills`, `Experience`, `Education`, `Certifications`, `Projects`).
   - Curated canonical skill taxonomy (~200+ technical & domain skills with alias normalization, e.g., `reactjs` -> `React`, `nodejs` -> `Node.js`, `postgres` -> `PostgreSQL`).
3. **Resume-to-Job Matching Algorithm (Transparent Estimation)**:
   - **Skill Overlap Score (65% weight)**: Exact + alias-normalized ratio of matched required/preferred job skills to total job skills.
   - **TF-IDF Cosine Similarity (25% weight)**: Scikit-learn `TfidfVectorizer` (unigrams + bigrams, English stop words removed) comparing full resume text against job title + description + requirements.
   - **Experience & Qualification Alignment (10% weight)**: Heuristic comparison of estimated years of experience extracted from resume date ranges vs. job experience requirement.
   - **Disclaimer**: All scores are algorithmic estimates derived from NLP extraction and TF-IDF similarity, not deterministic hiring decisions.
