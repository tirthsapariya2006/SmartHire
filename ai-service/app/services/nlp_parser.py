import os
import re
from datetime import datetime
from typing import Dict, List, Optional, Tuple
import spacy

from app.utils.skills_taxonomy import extract_skills_from_text

SECTION_HEADERS = {
    "summary": ["summary", "profile", "objective", "about me", "career objective", "professional summary"],
    "skills": ["skills", "technical skills", "core competencies", "technologies", "tech stack", "tools & technologies"],
    "experience": ["experience", "work experience", "employment", "professional experience", "work history", "internships"],
    "education": ["education", "academic background", "qualifications", "academic qualifications"],
    "certifications": ["certifications", "certificates", "licenses & certifications", "courses & certifications", "credentials"],
    "projects": ["projects", "key projects", "personal projects", "academic projects"],
}

DEGREE_KEYWORDS = [
    r"b\.?\s?tech", r"b\.?\s?e\.?", r"bachelor(?:'s)?", r"b\.?\s?sc", r"b\.?\s?c\.?\s?a",
    r"m\.?\s?tech", r"m\.?\s?e\.?", r"master(?:'s)?", r"m\.?\s?sc", r"m\.?\s?c\.?\s?a",
    r"m\.?\s?b\.?\s?a", r"ph\.?\s?d", r"doctorate", r"diploma", r"associate degree",
    r"high school", r"higher secondary", r"computer science", r"information technology",
]
DEGREE_REGEX = re.compile(r"(" + "|".join(DEGREE_KEYWORDS) + r")", re.IGNORECASE)

CERT_KEYWORDS = [
    "aws certified", "azure", "google cloud", "pmp", "scrum master", "csm",
    "comptia", "cissp", "cka", "ckad", "oracle certified", "meta front-end",
    "meta back-end", "ibm data science", "coursera", "udemy", "nptel",
    "tensorflow developer", "certified", "certification", "certificate",
]

DATE_RANGE_REGEX = re.compile(
    r"((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{1,2}/\d{4}|\b(?:19|20)\d{2}\b)"
    r"\s*(?:-|–|—|to)\s*"
    r"((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{1,2}/\d{4}|\b(?:19|20)\d{2}\b|present|current|now)",
    re.IGNORECASE,
)

_NLP_MODEL = None


def get_nlp():
    global _NLP_MODEL
    if _NLP_MODEL is not None:
        return _NLP_MODEL
    model_name = os.getenv("SPACY_MODEL", "en_core_web_sm")
    try:
        _NLP_MODEL = spacy.load(model_name)
    except Exception:
        _NLP_MODEL = spacy.blank("en")
        if "sentencizer" not in _NLP_MODEL.pipe_names:
            _NLP_MODEL.add_pipe("sentencizer")
    return _NLP_MODEL


def split_sections(text: str) -> Dict[str, str]:
    sections: Dict[str, List[str]] = {"header": []}
    current_section = "header"

    for line in text.splitlines():
        stripped = line.strip()
        lowered = re.sub(r"[:\-|]+$", "", stripped).strip().lower()
        matched_section = None
        if len(stripped) <= 45:
            for sec_name, aliases in SECTION_HEADERS.items():
                if lowered in aliases:
                    matched_section = sec_name
                    break
        if matched_section:
            current_section = matched_section
            sections.setdefault(current_section, [])
        else:
            sections.setdefault(current_section, []).append(stripped)

    return {k: "\n".join(v).strip() for k, v in sections.items() if v}


def extract_contact_info(text: str) -> Dict[str, Optional[str]]:
    email_match = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text)
    phone_match = re.search(r"(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}", text)
    linkedin_match = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[a-zA-Z0-9_-]+", text, re.I)
    github_match = re.search(r"(?:https?://)?(?:www\.)?github\.com/[a-zA-Z0-9_-]+", text, re.I)
    return {
        "email": email_match.group(0) if email_match else None,
        "phone": phone_match.group(0).strip() if phone_match else None,
        "linkedin": linkedin_match.group(0) if linkedin_match else None,
        "github": github_match.group(0) if github_match else None,
    }


def extract_education(text: str, sections: Dict[str, str], nlp) -> List[Dict[str, str]]:
    edu_text = sections.get("education", "")
    lines = edu_text.splitlines() if edu_text else [
        line for line in text.splitlines() if DEGREE_REGEX.search(line)
    ]

    entries = []
    seen = set()
    for idx, line in enumerate(lines):
        clean_line = line.strip("•-* ")
        if len(clean_line) < 4:
            continue
        has_degree = bool(DEGREE_REGEX.search(clean_line))
        has_inst_word = bool(re.search(r"\b(university|college|institute|school|academy|iit|nit)\b", clean_line, re.I))
        if not (has_degree or (edu_text and has_inst_word)):
            continue

        year_match = re.search(r"(?:19|20)\d{2}(?:\s*[-–]\s*(?:(?:19|20)\d{2}|present))?", clean_line, re.I)
        year = year_match.group(0) if year_match else ""

        institution = ""
        doc = nlp(clean_line)
        orgs = [ent.text for ent in doc.ents if ent.label_ == "ORG"]
        if orgs:
            institution = orgs[0]
        elif idx + 1 < len(lines) and re.search(r"\b(university|college|institute|school)\b", lines[idx + 1], re.I):
            institution = lines[idx + 1].strip("•-* ")

        key = clean_line.lower()
        if key not in seen:
            seen.add(key)
            entries.append({
                "degree": clean_line,
                "institution": institution,
                "year": year,
                "raw": clean_line,
            })

    return entries[:6]


def _parse_year(token: str) -> Optional[float]:
    lowered = token.strip().lower()
    if lowered in {"present", "current", "now"}:
        now = datetime.now()
        return now.year + (now.month - 1) / 12.0
    year_match = re.search(r"(19|20)\d{2}", lowered)
    if not year_match:
        return None
    year = int(year_match.group(0))
    months = {
        "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
        "jul": 7, "aug": 8, "sep": 9, "sept": 9, "oct": 10, "nov": 11, "dec": 12,
    }
    month_val = 6
    for m_name, m_num in months.items():
        if re.search(rf"\b{m_name}", lowered):
            month_val = m_num
            break
    return year + (month_val - 1) / 12.0


def extract_experience(text: str, sections: Dict[str, str], nlp) -> Tuple[List[Dict], float]:
    exp_text = sections.get("experience", "")
    target_text = exp_text if exp_text else text
    lines = [l.strip() for l in target_text.splitlines() if l.strip()]

    entries = []
    total_years = 0.0
    current_entry = None

    for line in lines:
        date_match = DATE_RANGE_REGEX.search(line)
        is_bullet = line.startswith(("•", "-", "*", "▪"))

        if date_match and not is_bullet:
            start_y = _parse_year(date_match.group(1))
            end_y = _parse_year(date_match.group(2))
            if start_y and end_y and end_y >= start_y:
                diff = min(end_y - start_y, 20.0)
                if exp_text or not DEGREE_REGEX.search(line):
                    total_years += diff

            if current_entry:
                entries.append(current_entry)

            cleaned_title = DATE_RANGE_REGEX.sub("", line).strip(" |–—-,")
            doc = nlp(cleaned_title)
            orgs = [ent.text for ent in doc.ents if ent.label_ == "ORG"]
            company = orgs[0] if orgs else ""
            title = cleaned_title
            if " at " in cleaned_title.lower():
                parts = re.split(r"\s+at\s+", cleaned_title, maxsplit=1, flags=re.I)
                title, company = parts[0].strip(), parts[1].strip()
            elif " | " in cleaned_title:
                parts = cleaned_title.split(" | ", 1)
                title, company = parts[0].strip(), parts[1].strip()

            current_entry = {
                "title": title or "Role",
                "company": company,
                "duration": date_match.group(0),
                "highlights": [],
            }
        elif current_entry and is_bullet and len(current_entry["highlights"]) < 4:
            current_entry["highlights"].append(line.lstrip("•-*▪ ").strip())

    if current_entry:
        entries.append(current_entry)

    # Fallback explicit mention like "3+ years of experience"
    explicit_years_matches = re.findall(r"(\d+(?:\.\d+)?)\+?\s+years?\s+(?:of\s+)?experience", text, re.I)
    if explicit_years_matches:
        explicit_max = max(float(y) for y in explicit_years_matches)
        total_years = max(total_years, min(explicit_max, 30.0))

    return entries[:8], round(min(total_years, 35.0), 1)


def extract_certifications(text: str, sections: Dict[str, str]) -> List[str]:
    cert_section = sections.get("certifications", "")
    candidates = []
    if cert_section:
        candidates.extend(cert_section.splitlines())
    else:
        for line in text.splitlines():
            lowered = line.lower()
            if any(kw in lowered for kw in CERT_KEYWORDS):
                candidates.append(line)

    certs = []
    seen = set()
    for line in candidates:
        clean = line.strip("•-*▪ ").strip()
        if 5 <= len(clean) <= 140 and clean.lower() not in seen:
            seen.add(clean.lower())
            certs.append(clean)
    return certs[:10]


def evaluate_resume_quality(text: str, sections: Dict[str, str], skills: List[str], education: List[Dict], experience: List[Dict]) -> Dict:
    words = len(text.split())
    detected = [sec for sec in ["summary", "skills", "experience", "education", "certifications", "projects"] if sec in sections]
    suggestions = []
    score = 40

    if words >= 180:
        score += 10
    else:
        suggestions.append("Expand your resume with concrete project or role descriptions (aim for 250–650 words).")

    if len(skills) >= 6:
        score += 15
    else:
        suggestions.append("List more specific technical and domain skills clearly in a dedicated Skills section.")

    if experience:
        score += 15
    else:
        suggestions.append("Include work experience or internship entries with clear date ranges (e.g., Jan 2024 – Present).")

    if education:
        score += 10
    else:
        suggestions.append("Include full degree title, institution name, and graduation year in your Education section.")

    if re.search(r"\b\d+%|\$\d+|\d+\+", text):
        score += 10
    else:
        suggestions.append("Add measurable impact metrics (e.g., 'improved API latency by 35%') to strengthen bullet points.")

    return {
        "score": min(score, 100),
        "wordCount": words,
        "sectionsDetected": detected,
        "suggestions": suggestions,
    }


def parse_resume(text: str) -> Dict:
    nlp = get_nlp()
    sections = split_sections(text)
    skills, categorized_skills = extract_skills_from_text(text)
    education = extract_education(text, sections, nlp)
    experience, estimated_years = extract_experience(text, sections, nlp)
    certifications = extract_certifications(text, sections)
    contact_info = extract_contact_info(text)
    quality = evaluate_resume_quality(text, sections, skills, education, experience)

    return {
        "skills": skills,
        "categorizedSkills": categorized_skills,
        "education": education,
        "experience": experience,
        "certifications": certifications,
        "estimatedYearsExperience": estimated_years,
        "contactInfo": contact_info,
        "resumeQuality": quality,
    }
