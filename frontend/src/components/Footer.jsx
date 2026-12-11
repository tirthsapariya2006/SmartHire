import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

const Footer = () => (
  <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold text-white">
              Smart<span className="text-indigo-400">Hire</span>
            </span>
          </Link>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            AI-powered recruitment and resume intelligence platform built with React, Node.js, MongoDB, spaCy NLP, and
            Scikit-learn TF-IDF similarity scoring.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/jobs" className="hover:text-white transition">
                Browse Open Roles
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-white transition">
                Candidate Sign Up
              </Link>
            </li>
            <li>
              <Link to="/register?role=recruiter" className="hover:text-white transition">
                Recruiter Portal
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-white transition">
                Sign In
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">AI Engine</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li>PyMuPDF &amp; pdfplumber Parsing</li>
            <li>spaCy Entity Extraction</li>
            <li>TF-IDF Cosine Matching</li>
            <li>Skill Gap Diagnostics</li>
          </ul>
        </div>
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-500 sm:flex-row">
        <p>© {new Date().getFullYear()} SmartHire AI Recruitment Platform. All rights reserved.</p>
        <p>Built as an 8th-Semester Engineering Major Project • MERN + FastAPI NLP</p>
      </div>
    </div>
  </footer>
);

export default Footer;
