import re
from typing import Dict, List, Tuple

# Curated technical & professional skill taxonomy grouped by category.
# Each entry maps canonical display name -> list of lowercase aliases/synonyms.
SKILL_TAXONOMY: Dict[str, Dict[str, List[str]]] = {
    "Frontend": {
        "React": ["react", "reactjs", "react.js"],
        "Next.js": ["next.js", "nextjs", "next js"],
        "Vue.js": ["vue", "vuejs", "vue.js"],
        "Angular": ["angular", "angularjs"],
        "TypeScript": ["typescript"],
        "JavaScript": ["javascript", "ecmascript", "es6", "es2015"],
        "HTML5": ["html", "html5"],
        "CSS3": ["css", "css3"],
        "Tailwind CSS": ["tailwind", "tailwindcss", "tailwind css"],
        "Redux": ["redux", "redux toolkit", "rtk"],
        "SASS": ["sass", "scss"],
        "Bootstrap": ["bootstrap"],
        "Vite": ["vite", "vitejs"],
        "Webpack": ["webpack"],
        "Material UI": ["material ui", "mui"],
        "GraphQL": ["graphql", "apollo"],
    },
    "Backend": {
        "Node.js": ["node.js", "nodejs", "node js"],
        "Express.js": ["express", "express.js", "expressjs"],
        "Python": ["python", "python3"],
        "FastAPI": ["fastapi"],
        "Django": ["django"],
        "Flask": ["flask"],
        "Java": ["java"],
        "Spring Boot": ["spring boot", "springboot", "spring framework"],
        "C#": ["c#", "csharp"],
        ".NET": [".net", "asp.net", "dotnet"],
        "Go": ["golang"],
        "Ruby on Rails": ["ruby on rails", "rails"],
        "PHP": ["php"],
        "Laravel": ["laravel"],
        "REST API": ["rest", "rest api", "restful", "restful apis"],
        "Microservices": ["microservices", "microservice architecture"],
        "Socket.io": ["socket.io", "websockets", "websocket"],
    },
    "Databases": {
        "MongoDB": ["mongodb", "mongo"],
        "Mongoose": ["mongoose"],
        "PostgreSQL": ["postgresql", "postgres"],
        "MySQL": ["mysql"],
        "SQLite": ["sqlite"],
        "Redis": ["redis"],
        "SQL": ["sql"],
        "Firebase": ["firebase", "firestore"],
        "Supabase": ["supabase"],
        "Elasticsearch": ["elasticsearch", "elastic search"],
        "Prisma": ["prisma"],
        "Oracle": ["oracle db", "pl/sql"],
    },
    "Cloud & DevOps": {
        "AWS": ["aws", "amazon web services", "ec2", "s3", "lambda"],
        "Azure": ["azure", "microsoft azure"],
        "Google Cloud": ["gcp", "google cloud", "google cloud platform"],
        "Docker": ["docker", "dockerfile"],
        "Kubernetes": ["kubernetes", "k8s"],
        "CI/CD": ["ci/cd", "cicd", "github actions", "gitlab ci", "jenkins"],
        "Terraform": ["terraform"],
        "Linux": ["linux", "ubuntu", "bash", "shell scripting"],
        "Nginx": ["nginx"],
        "Vercel": ["vercel"],
        "Render": ["render"],
        "Netlify": ["netlify"],
        "Git": ["git"],
        "GitHub": ["github"],
    },
    "AI & Data Science": {
        "Machine Learning": ["machine learning", "ml"],
        "Deep Learning": ["deep learning", "neural networks"],
        "NLP": ["nlp", "natural language processing"],
        "spaCy": ["spacy"],
        "Scikit-learn": ["scikit-learn", "sklearn", "scikit learn"],
        "TensorFlow": ["tensorflow"],
        "PyTorch": ["pytorch"],
        "Pandas": ["pandas"],
        "NumPy": ["numpy"],
        "Data Analysis": ["data analysis", "data analytics", "eda"],
        "Data Visualization": ["data visualization", "matplotlib", "seaborn", "recharts", "chart.js", "tableau", "power bi"],
        "LLM": ["llm", "large language models", "langchain", "openai", "rag"],
        "Computer Vision": ["computer vision", "opencv"],
        "SQL Analytics": ["data warehousing", "etl", "spark", "pyspark"],
    },
    "Mobile": {
        "React Native": ["react native"],
        "Flutter": ["flutter"],
        "Dart": ["dart"],
        "Android": ["android", "kotlin", "jetpack compose"],
        "iOS": ["ios", "swift", "swiftui"],
    },
    "Testing & Security": {
        "Jest": ["jest"],
        "Cypress": ["cypress"],
        "Playwright": ["playwright"],
        "Pytest": ["pytest"],
        "Selenium": ["selenium"],
        "Postman": ["postman"],
        "JWT": ["jwt", "json web token"],
        "OAuth": ["oauth", "oauth2"],
        "Cybersecurity": ["cybersecurity", "owasp", "penetration testing", "appsec"],
    },
    "Design & Product": {
        "Figma": ["figma"],
        "UI/UX Design": ["ui/ux", "ux design", "ui design", "wireframing", "prototyping"],
        "Agile": ["agile", "scrum", "kanban", "jira"],
        "System Design": ["system design", "software architecture"],
        "Product Management": ["product management", "roadmap"],
    },
}

# Build reverse lookup: alias -> (canonical_name, category)
ALIAS_TO_SKILL: Dict[str, Tuple[str, str]] = {}
for category, skills in SKILL_TAXONOMY.items():
    for canonical, aliases in skills.items():
        ALIAS_TO_SKILL[canonical.lower()] = (canonical, category)
        for alias in aliases:
            ALIAS_TO_SKILL[alias.lower()] = (canonical, category)


def _build_pattern(term: str) -> re.Pattern:
    escaped = re.escape(term)
    # Use strict boundaries even for terms containing punctuation like C#, .NET, Node.js
    return re.compile(rf"(?<![a-zA-Z0-9_]){escaped}(?![a-zA-Z0-9_])", re.IGNORECASE)


SKILL_PATTERNS: List[Tuple[re.Pattern, str, str]] = [
    (_build_pattern(alias), canonical, category)
    for alias, (canonical, category) in sorted(
        ALIAS_TO_SKILL.items(), key=lambda item: len(item[0]), reverse=True
    )
]


def normalize_skill(skill_text: str) -> str:
    cleaned = skill_text.strip().lower()
    if cleaned in ALIAS_TO_SKILL:
        return ALIAS_TO_SKILL[cleaned][0]
    return skill_text.strip()


def extract_skills_from_text(text: str) -> Tuple[List[str], Dict[str, List[str]]]:
    if not text:
        return [], {}

    found_canonical: Dict[str, str] = {}
    for pattern, canonical, category in SKILL_PATTERNS:
        if canonical in found_canonical:
            continue
        if pattern.search(text):
            found_canonical[canonical] = category

    # Also detect standalone "Go" or "C" or "C++" carefully when paired with tech context
    if "C++" not in found_canonical and re.search(r"(?<![a-zA-Z0-9])c\+\+(?![a-zA-Z0-9])", text, re.I):
        found_canonical["C++"] = "Backend"
    if "Go" not in found_canonical and re.search(r"\bGo\s*(?:lang|,|/|\|)", text):
        found_canonical["Go"] = "Backend"

    categorized: Dict[str, List[str]] = {}
    for skill, category in found_canonical.items():
        categorized.setdefault(category, []).append(skill)

    skills_list = sorted(found_canonical.keys(), key=str.lower)
    return skills_list, categorized
