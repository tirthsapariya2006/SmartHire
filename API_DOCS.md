# SmartHire REST API Documentation

Base URL (Local): `http://localhost:5000/api`

All protected endpoints require header:
`Authorization: Bearer <JWT_TOKEN>`

---

## 1. Health Check
- `GET /health` — Verifies backend status and Python AI service connectivity.

## 2. Authentication (`/api/auth`)
- `POST /auth/register` — Register a `jobseeker` or `recruiter` (`name`, `email`, `password`, `role`, `location`, optional `companyName`, `industry`).
- `POST /auth/login` — Authenticate with `email` and `password`. Returns `{ token, user }`.
- `POST /auth/logout` *(Protected)* — Logs sign-out event.
- `GET /auth/me` *(Protected)* — Returns current user profile.
- `PUT /auth/profile` *(Protected)* — Updates user profile (`name`, `phone`, `location`, `headline`, `bio`, `skills`, `experienceYears`, `education`, URLs).

## 3. Jobs (`/api/jobs`)
- `GET /jobs/stats/public` — Public landing page statistics, featured jobs, and active categories.
- `GET /jobs` — Search and filter active jobs (`q`, `title`, `company`, `location`, `category`, `skill`, `jobType`, `experienceMax`, `salaryMin`, `sort`, `page`, `limit`).
- `GET /jobs/:id` — Full job details, company metadata, `isSaved`, `hasApplied`.
- `POST /jobs` *(Recruiter / Admin)* — Create a new job posting.
- `PUT /jobs/:id` *(Recruiter owner / Admin)* — Edit job fields or toggle `active`/`closed`.
- `DELETE /jobs/:id` *(Recruiter owner / Admin)* — Delete job and cascade applications/saves.
- `POST /jobs/:id/save` *(Job Seeker)* — Toggle bookmark on a job.
- `GET /jobs/saved/mine` *(Job Seeker)* — List saved jobs.
- `GET /jobs/recruiter/mine` *(Recruiter / Admin)* — List jobs posted by the recruiter.

## 4. Applications (`/api/applications`)
- `POST /applications` *(Job Seeker)* — Apply to a job (`jobId`, optional `resumeId`, `coverLetter`). Automatically computes AI match score via FastAPI service.
- `GET /applications/mine` *(Job Seeker)* — List candidate's applications and current statuses.
- `GET /applications/recruiter` *(Recruiter / Admin)* — List applicants sorted by `aiMatchScore` descending, plus recruitment analytics (`totalApplications`, `avgMatchScore`, `statusCounts`). Filterable by `jobId` and `status`.
- `PUT /applications/:id/status` *(Recruiter owner / Admin)* — Update status (`pending`, `reviewed`, `shortlisted`, `interview`, `rejected`, `hired`) and `recruiterNotes`.

## 5. AI Resume Analysis (`/api/resumes`)
- `POST /resumes/upload` *(Job Seeker)* — Multipart form-data (`resume` PDF file, max 5MB). Validates PDF signature, extracts text via FastAPI (`PyMuPDF`/`pdfplumber`), runs spaCy + Scikit-learn TF-IDF matching against live jobs, stores `Resume` document, and returns complete report.
- `POST /resumes/:id/reanalyze` *(Job Seeker)* — Recomputes job recommendations against current live openings.
- `GET /resumes/mine` *(Job Seeker)* — List uploaded resumes.
- `GET /resumes/latest` *(Job Seeker)* — Get primary/latest resume analysis report.
- `GET /resumes/:id/download` *(Owner / Recruiter of applicant / Admin)* — Streams PDF securely.
- `DELETE /resumes/:id` *(Job Seeker owner)* — Deletes resume file and database record.

## 6. Companies (`/api/companies`)
- `GET /companies/mine` *(Recruiter / Admin)* — Get recruiter's company profile.
- `PUT /companies/mine` *(Recruiter / Admin)* — Create or update company profile.

## 7. Notifications (`/api/notifications`)
- `GET /notifications` *(Protected)* — Get recent notifications & unread count.
- `PUT /notifications/:id/read` *(Protected)* — Mark notification read.
- `PUT /notifications/read-all` *(Protected)* — Mark all read.

## 8. Admin (`/api/admin`, Admin role required)
- `GET /admin/overview` — User, recruiter, job seeker, job, application, and resume counts + chart aggregations + recent activity.
- `GET /admin/users` — List/filter users (`role`, `search`, `status`).
- `PATCH /admin/users/:id/status` — Suspend or activate user.
- `DELETE /admin/users/:id` — Delete user account.
- `GET /admin/recruiters` — List recruiters with company verification status and job counts.
- `PATCH /admin/recruiters/:id/verify` — Toggle company verification.
- `GET /admin/jobs` — List all jobs for moderation.
- `PATCH /admin/jobs/:id/status` — Set job status (`active`, `closed`, `removed`).
- `GET /admin/activity` — Full platform audit activity logs.

---

## 9. Python AI Service (`/api/ai` on port `8000`)
- `GET /health` — Service & spaCy pipeline status.
- `POST /api/ai/analyze-resume-pdf` — Multipart PDF + `jobs_json` -> returns extracted text, skills, categorizedSkills, education, experience, certifications, resumeQuality, recommendedJobs, methodologyNote.
- `POST /api/ai/analyze-resume-text` — JSON `resumeText` + `jobs` -> returns full NLP analysis.
- `POST /api/ai/match-jobs` — Ranks list of jobs for a parsed resume.
- `POST /api/ai/match-candidate` — Computes detailed match score for one `(resume, job)` pair.
