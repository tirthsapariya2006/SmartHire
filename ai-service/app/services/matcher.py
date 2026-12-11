from typing import Dict, List
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.models.schemas import JobInput
from app.utils.skills_taxonomy import extract_skills_from_text, normalize_skill


METHODOLOGY_NOTE = (
    "Match scores are algorithmic estimates computed from NLP skill normalization (65% weight), "
    "Scikit-learn TF-IDF cosine similarity between resume and job descriptions (25% weight), "
    "and estimated years of experience alignment (10% weight). They assist screening and do not "
    "replace human evaluation."
)


def _recommendation_label(score: int) -> str:
    if score >= 80:
        return "Strong Match"
    if score >= 60:
        return "Good Match"
    if score >= 40:
        return "Fair Match"
    return "Low Match"


def compute_job_match(
    resume_text: str,
    extracted_skills: List[str],
    estimated_years: float,
    job: JobInput,
) -> Dict:
    # 1. Determine normalized job skills from explicit skills list + description/requirements
    job_doc_text = " ".join(
        [job.title, job.category or "", job.description, " ".join(job.requirements), " ".join(job.skills)]
    ).strip()
    inferred_job_skills, _ = extract_skills_from_text(job_doc_text)

    normalized_explicit = [normalize_skill(s) for s in job.skills if s.strip()]
    job_skills_set = []
    seen = set()
    for skill in normalized_explicit + inferred_job_skills:
        if skill.lower() not in seen:
            seen.add(skill.lower())
            job_skills_set.append(skill)

    resume_skills_lower = {normalize_skill(s).lower(): normalize_skill(s) for s in extracted_skills}

    matched_skills = [s for s in job_skills_set if s.lower() in resume_skills_lower]
    missing_skills = [s for s in job_skills_set if s.lower() not in resume_skills_lower]

    if job_skills_set:
        skill_ratio = len(matched_skills) / len(job_skills_set)
    else:
        skill_ratio = 0.5 if extracted_skills else 0.0
    skill_score = round(skill_ratio * 100)

    # 2. Scikit-learn TF-IDF cosine similarity
    tfidf_ratio = 0.0
    if resume_text.strip() and job_doc_text:
        try:
            vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=3000)
            matrix = vectorizer.fit_transform([resume_text, job_doc_text])
            sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
            # Scale cosine similarity gently because raw TF-IDF across different document lengths is typically 0.05 - 0.55
            tfidf_ratio = min(sim * 2.0, 1.0)
        except ValueError:
            tfidf_ratio = 0.0
    tfidf_score = round(tfidf_ratio * 100)

    # 3. Experience alignment score
    req_min = max(0, job.experienceMin or 0)
    if req_min == 0:
        exp_ratio = 1.0
    elif estimated_years >= req_min:
        exp_ratio = 1.0
    else:
        exp_ratio = max(0.25, estimated_years / float(req_min))
    experience_score = round(exp_ratio * 100)

    # Weighted composite score
    composite = round(0.65 * skill_score + 0.25 * tfidf_score + 0.10 * experience_score)
    composite = max(0, min(100, composite))
    recommendation = _recommendation_label(composite)

    explanation = (
        f"Matched {len(matched_skills)} of {len(job_skills_set)} key job skills "
        f"(Skill overlap: {skill_score}%, Text similarity: {tfidf_score}%, Experience fit: {experience_score}%)."
    )

    return {
        "jobId": job.jobId,
        "title": job.title,
        "company": job.company or "",
        "matchScore": composite,
        "skillScore": skill_score,
        "tfidfScore": tfidf_score,
        "experienceScore": experience_score,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "recommendation": recommendation,
        "explanation": explanation,
    }


def rank_jobs_for_resume(
    resume_text: str,
    extracted_skills: List[str],
    estimated_years: float,
    jobs: List[JobInput],
) -> List[Dict]:
    results = [
        compute_job_match(resume_text, extracted_skills, estimated_years, job)
        for job in jobs
    ]
    results.sort(key=lambda item: item["matchScore"], reverse=True)
    return results
