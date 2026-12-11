import io
import re
from typing import Tuple
import pymupdf
import pdfplumber


def _clean_extracted_text(raw_text: str) -> str:
    if not raw_text:
        return ""
    lines = []
    for line in raw_text.splitlines():
        normalized = re.sub(r"[ \t]+", " ", line).strip()
        if normalized:
            lines.append(normalized)
    return "\n".join(lines)


def extract_text_from_pdf(pdf_bytes: bytes) -> Tuple[str, str]:
    """
    Extracts text from PDF bytes using PyMuPDF first, falling back to pdfplumber
    when PyMuPDF returns minimal text (e.g., complex multi-column tables).
    Returns (cleaned_text, engine_used).
    """
    pymupdf_text = ""
    try:
        with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
            pages_text = [page.get_text("text") for page in doc]
            pymupdf_text = _clean_extracted_text("\n".join(pages_text))
    except Exception:
        pymupdf_text = ""

    if len(pymupdf_text) >= 120:
        return pymupdf_text, "PyMuPDF"

    pdfplumber_text = ""
    try:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            pages_text = []
            for page in pdf.pages:
                text = page.extract_text() or ""
                pages_text.append(text)
            pdfplumber_text = _clean_extracted_text("\n".join(pages_text))
    except Exception:
        pdfplumber_text = ""

    if len(pdfplumber_text) > len(pymupdf_text):
        return pdfplumber_text, "pdfplumber"

    return pymupdf_text, "PyMuPDF"
