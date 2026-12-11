import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import JobCard from '../components/JobCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

const TESTIMONIALS = [
  {
    name: 'Riya Deshmukh',
    role: 'Full Stack Developer • Placed at TechNova',
    quote:
      'SmartHire’s AI Resume Lab pinpointed that my resume lacked Docker and AWS keywords for cloud full-stack roles. After upskilling, my match score jumped from 64% to 88%.',
  },
  {
    name: 'Ananya Sharma',
    role: 'Head of Talent • TechNova Cloud',
    quote:
      'Ranking incoming applicants by skill overlap and TF-IDF relevance saved our engineering hiring team hours of manual screening every week.',
  },
  {
    name: 'Karan Verma',
    role: 'ML Engineer • FinPulse Analytics',
    quote:
      'Instead of guessing which roles fit my Python and spaCy background, SmartHire surfaced the exact openings where my skills aligned best.',
  },
];

const LandingPage = () => {
  const navigate = useNavigate();
  const [searchQ, setSearchQ] = useState('');
  const [searchLoc, setSearchLoc] = useState('');
  const [publicData, setPublicData] = useState({
    stats: { activeJobs: 0, companies: 0, jobSeekers: 0, applications: 0 },
    featuredJobs: [],
    categories: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPublic = async () => {
      try {
        const { data } = await api.get('/jobs/stats/public');
        setPublicData({
          stats: data.stats || { activeJobs: 0, companies: 0, jobSeekers: 0, applications: 0 },
          featuredJobs: data.featuredJobs || [],
          categories: data.categories || [],
        });
      } catch {
        // Keep defaults if offline
      } finally {
        setLoading(false);
      }
    };
    fetchPublic();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQ.trim()) params.set('q', searchQ.trim());
    if (searchLoc.trim()) params.set('location', searchLoc.trim());
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-navy-900 to-indigo-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(99,102,241,0.28),_transparent_45%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                NLP-Powered Resume Intelligence &amp; Talent Matching
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
                Hire Smarter.{' '}
                <span className="bg-gradient-to-r from-indigo-400 to-sky-300 bg-clip-text text-transparent">
                  Match Faster
                </span>{' '}
                with AI Resume Analysis.
              </h1>

              <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg leading-relaxed">
                SmartHire parses PDF resumes with spaCy NLP and ranks candidates against live openings using TF-IDF
                cosine similarity—giving job seekers actionable skill gap insights and recruiters instant match scores.
              </p>

              {/* Search Jobs Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="mt-8 flex flex-col gap-2.5 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-2 shadow-2xl sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3">
                  <Search className="h-5 w-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Job title, skill (e.g. React, Python), or company"
                    className="w-full bg-transparent py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
                  />
                </div>
                <div className="hidden h-7 w-px bg-slate-700 sm:block" />
                <div className="flex flex-1 items-center gap-2.5 px-3">
                  <MapPin className="h-5 w-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={searchLoc}
                    onChange={(e) => setSearchLoc(e.target.value)}
                    placeholder="Location or Remote"
                    className="w-full bg-transparent py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-primary py-3 px-6 rounded-xl shrink-0">
                  Search Jobs
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="font-semibold text-slate-400">Popular categories:</span>
                {(publicData.categories.length > 0
                  ? publicData.categories.slice(0, 4).map((c) => c.name)
                  : ['Software Engineering', 'AI & Data Science', 'Frontend Development', 'Cloud & DevOps']
                ).map((cat) => (
                  <Link
                    key={cat}
                    to={`/jobs?category=${encodeURIComponent(cat)}`}
                    className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 hover:bg-white/20 transition"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>

            {/* Hero AI Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white">
                      <BrainCircuit className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">Sample AI Resume Report</p>
                      <p className="text-xs text-indigo-200">PyMuPDF + spaCy + Scikit-learn</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 border border-emerald-400/30">
                    85% Match
                  </span>
                </div>

                <div className="mt-5 space-y-4 text-xs">
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-indigo-200 mb-2">Extracted Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {['React', 'JavaScript', 'Node.js', 'MongoDB', 'Express.js', 'REST API'].map((s) => (
                        <span key={s} className="rounded-lg bg-white/15 px-2.5 py-1 font-medium text-white">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl bg-navy-900/60 p-3.5 border border-white/10">
                    <div className="flex justify-between text-slate-200 font-semibold">
                      <span>Target Role: Full Stack Developer</span>
                      <span className="text-emerald-300">Good Match</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-700 overflow-hidden">
                      <div className="h-full w-[85%] rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400" />
                    </div>
                  </div>

                  <div>
                    <p className="font-semibold uppercase tracking-wider text-rose-200 mb-2">
                      Identified Skill Gaps
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {['Docker', 'AWS'].map((s) => (
                        <span
                          key={s}
                          className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 font-medium text-rose-200"
                        >
                          + Learn {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <Link
                  to="/register"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-bold text-navy-900 transition hover:bg-indigo-50"
                >
                  Analyze Your Resume Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Statistics */}
      <section className="border-y border-slate-800 bg-slate-900/70">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
                <Briefcase className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">{publicData.stats.activeJobs}</p>
                <p className="text-xs font-medium text-slate-400">Active Job Openings</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">{publicData.stats.companies}</p>
                <p className="text-xs font-medium text-slate-400">Hiring Companies</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">{publicData.stats.jobSeekers}</p>
                <p className="text-xs font-medium text-slate-400">Registered Candidates</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">{publicData.stats.applications}</p>
                <p className="text-xs font-medium text-slate-400">Applications Scored</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="mx-auto max-w-7xl w-full px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Live Opportunities</span>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">Featured Job Openings</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Explore top roles actively hiring and see how your resume aligns before applying.
            </p>
          </div>
          <Link to="/jobs" className="btn-secondary shrink-0">
            Explore All Jobs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="py-16">
            <LoadingSpinner label="Loading live job openings..." />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {publicData.featuredJobs.map((job) => (
              <JobCard key={job._id} job={job} showSave={false} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-slate-900/60 border-y border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Workflow</span>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">How SmartHire Works</h2>
            <p className="mt-2 text-sm text-slate-400">
              Built for transparency and speed across job seekers, recruiters, and platform administrators.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            <div className="card p-6 border-slate-800">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white font-bold">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-100">1. Upload PDF Resume</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Upload your resume in PDF format. Our FastAPI microservice extracts clean text using PyMuPDF and
                pdfplumber without losing structure.
              </p>
            </div>

            <div className="card p-6 border-slate-800">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-700 text-white font-bold">
                <BrainCircuit className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-100">2. NLP &amp; TF-IDF Matching</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                spaCy extracts skills, education, experience, and certifications while Scikit-learn computes TF-IDF
                cosine similarity against every active job description.
              </p>
            </div>

            <div className="card p-6 border-slate-800">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white font-bold">
                <Target className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-100">3. Apply &amp; Track Progress</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Review missing skills, apply to high-fit roles in one click, and track real-time shortlisting updates
                from recruiters.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Resume Analysis Deep Dive */}
      <section id="ai-analysis" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-navy-900 to-indigo-900 p-8 text-white sm:p-12 shadow-xl">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 border border-indigo-400/30">
                <Zap className="h-3.5 w-3.5" />
                Explainable AI Architecture
              </span>
              <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">
                Transparent Resume Scoring — No Black-Box Guesswork
              </h2>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                Every match score on SmartHire is a reproducible algorithmic estimate derived from three measurable
                factors: canonical skill overlap (65%), TF-IDF textual similarity (25%), and experience alignment (10%).
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  Identifies 250+ normalized technical &amp; domain skills
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  Highlights exact missing skills to close readiness gaps
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
                  Secures candidate PDFs with JWT &amp; role-based authorization
                </li>
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10">
                <p className="text-3xl font-extrabold text-indigo-300">65%</p>
                <p className="mt-1 text-sm font-bold">Skill Overlap Weight</p>
                <p className="mt-1 text-xs text-slate-300">Alias-normalized technical &amp; tool matching.</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10">
                <p className="text-3xl font-extrabold text-sky-300">25%</p>
                <p className="mt-1 text-sm font-bold">TF-IDF Similarity</p>
                <p className="mt-1 text-xs text-slate-300">Scikit-learn n-gram cosine similarity score.</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10">
                <p className="text-3xl font-extrabold text-emerald-300">10%</p>
                <p className="mt-1 text-sm font-bold">Experience Fit</p>
                <p className="mt-1 text-xs text-slate-300">Extracted timeline vs. role minimum years.</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10">
                <p className="text-3xl font-extrabold text-amber-300">3</p>
                <p className="mt-1 text-sm font-bold">Dedicated Portals</p>
                <p className="mt-1 text-xs text-slate-300">Tailored dashboards for Seekers, Recruiters &amp; Admins.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-slate-900/50 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Feedback</span>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Trusted by Candidates &amp; Hiring Teams
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="card p-6 flex flex-col justify-between">
                <p className="text-sm text-slate-300 leading-relaxed italic">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <p className="text-sm font-bold text-slate-100">{t.name}</p>
                  <p className="text-xs text-indigo-400 font-medium">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;
