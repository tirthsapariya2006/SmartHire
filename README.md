# SmartHire — AI-Powered Job Portal with Resume Analysis

SmartHire is a full-stack recruitment SaaS platform featuring role-based portals (**Job Seeker**, **Recruiter**, **Admin**) and an integrated **Python NLP & Machine Learning AI Resume Analysis microservice**.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express.js, Mongoose ODM, JWT, bcryptjs, Multer, Express Validator, Helmet
- **Database:** MongoDB Atlas
- **AI Microservice:** Python, FastAPI, Uvicorn, PyMuPDF (`pymupdf`), pdfplumber, spaCy (`en_core_web_sm`), Scikit-learn (`TfidfVectorizer` + cosine similarity)

---

## Project Structure

```text
SmartHire/
├── frontend/               # React + Vite + Tailwind SaaS UI
├── backend/                # Node.js + Express REST API + Mongoose Models
├── ai-service/             # Python + FastAPI + spaCy + Scikit-learn NLP Service
├── ARCHITECTURE.md         # System design & AI scoring methodology
├── API_DOCS.md             # Complete REST API reference
└── README.md               # Setup, testing, and deployment guide
```

---

## Local Development Setup

### 1. Prerequisites
- **Node.js** v18+ (tested with v20.18.1)
- **Python** 3.10+ (tested with 3.13.3)
- **MongoDB Atlas** connection string

### 2. Configure Environment Variables
Copy the `.env.example` files to `.env` in each module (`backend/`, `frontend/`, `ai-service/`) and fill in your values:
- `backend/.env`: `MONGODB_URI`, `JWT_SECRET`, `AI_SERVICE_URL=http://127.0.0.1:8000`, `CLIENT_URL=http://localhost:5173`
- `frontend/.env`: `VITE_API_URL=http://localhost:5000/api`
- `ai-service/.env`: `PORT=8000`, `SPACY_MODEL=en_core_web_sm`

### 3. Start the Python AI Service (`ai-service/`)
```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m spacy download en_core_web_sm
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Health check: `http://127.0.0.1:8000/health`

### 4. Seed Database & Start Backend API (`backend/`)
```powershell
cd backend
npm install
npm run seed
npm run dev
```
Health check: `http://localhost:5000/api/health`

### 5. Start Frontend Application (`frontend/`)
```powershell
cd frontend
npm install
npm run dev
```
Open: `http://localhost:5173`

---

## Demo Accounts (Seeded via `npm run seed`)

All demo accounts share password: `Password123!`

| Role | Email | Portal URL |
| :--- | :--- | :--- |
| **Job Seeker** | `aarav@smarthire.ai` | `/dashboard` |
| **Recruiter** | `recruiter@technova.io` | `/recruiter` |
| **Admin** | `admin@smarthire.ai` | `/admin` |

---

## AI Resume Analysis Methodology

1. **PDF Text Extraction:** Uses **PyMuPDF** (`pymupdf`) with automatic **pdfplumber** fallback for multi-column or table-heavy resumes.
2. **NLP & Entity Parsing:** Uses **spaCy** (`en_core_web_sm`) plus section boundary heuristics to extract Education, Work Experience (with estimated years from date ranges), Certifications, Contact Info, and Resume Quality metrics.
3. **Canonical Skill Normalization:** Maps 250+ technical and domain skills and aliases (e.g., `reactjs` → `React`, `nodejs` → `Node.js`, `sklearn` → `Scikit-learn`).
4. **Transparent Match Scoring:**
   - **65%** Canonical Skill Overlap (`matchedSkills / totalJobSkills`)
   - **25%** Scikit-learn TF-IDF Cosine Similarity (`ngram_range=(1,2)`)
   - **10%** Experience Years Alignment
   - Every report explicitly notes that match scores are algorithmic estimates for screening assistance.

---

## Testing Instructions

### AI Service Unit & PDF Integration Tests
```powershell
cd ai-service
.\.venv\Scripts\python.exe -m pytest -v
```

### Backend REST API Integration Tests
Ensure the AI service (`:8000`) and MongoDB Atlas are reachable, then run:
```powershell
cd backend
npm test
```

### Frontend Production Build Verification
```powershell
cd frontend
npm run build
```

---

## Deployment Guide

### Option A: One-Click Render Blueprint (`render.yaml`) for Backend + AI Service
1. In **MongoDB Atlas → Network Access**, allow `0.0.0.0/0` so Render servers can connect.
2. In **Render**, choose **New → Blueprint**, select this GitHub repo (`SmartHire`), and Render reads [`render.yaml`](./render.yaml) to deploy both `smarthire-ai` and `smarthire-backend` automatically.
3. Provide the prompted secret environment variables:
   - `MONGODB_URI`: Your MongoDB Atlas connection string (ending in `/smarthire?retryWrites=true&w=majority`).
   - `CLIENT_URL`: Your deployed Vercel frontend URL (e.g., `https://smart-hire.vercel.app`).

### Option B: Manual Service Setup

#### 1. Python AI Service (Render Web Service)
- **Root Directory:** `ai-service`
- **Environment:** Python (`PYTHON_VERSION=3.12.8`)
- **Build Command:** `pip install -r requirements.txt && python -m spacy download en_core_web_sm`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/health`

#### 2. Node.js Backend (Render Web Service)
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Env Vars:** `MONGODB_URI`, `JWT_SECRET`, `AI_SERVICE_URL` (your deployed AI service URL), `CLIENT_URL` (your Vercel URL), `NODE_ENV=production`

### 3. React Frontend (Vercel)
- **Root Directory:** `frontend` (or leave as `.` — both root [`vercel.json`](./vercel.json) and [`frontend/vercel.json`](./frontend/vercel.json) are configured)
- **Framework Preset:** Vite
- **Build Command:** `npm run build` (when Root Directory is `frontend`)
- **Output Directory:** `dist` (or `frontend/dist` from root)
- **Env Var:** `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
