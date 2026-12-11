import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  MapPin,
  Send,
  Sparkles,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const JobDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [application, setApplication] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applying, setApplying] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadJob = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/jobs/${id}`);
        setJob(data.job);
        setIsSaved(data.isSaved);
        setHasApplied(data.hasApplied);
        setApplication(data.application);

        if (user?.role === 'jobseeker') {
          const resData = await api.get('/resumes/mine');
          const list = resData.data.resumes || [];
          setResumes(list);
          if (list.length > 0) setSelectedResumeId(list[0]._id);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load job details.');
      } finally {
        setLoading(false);
      }
    };
    loadJob();
  }, [id, user, toast]);

  const handleToggleSave = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/jobs/${id}/save`);
      setIsSaved(data.saved);
      toast.success(data.saved ? 'Job saved.' : 'Removed from saved jobs.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update bookmark.');
    }
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setApplying(true);
    try {
      const { data } = await api.post('/applications', {
        jobId: job._id,
        resumeId: selectedResumeId || undefined,
        coverLetter,
      });
      setHasApplied(true);
      setApplication(data.application);
      setShowApplyModal(false);
      toast.success(
        `Applied! AI Match Score estimated at ${data.application.aiMatchScore}%.`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit application.');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-950">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner size="lg" label="Loading job details..." />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-950">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <h2 className="text-xl font-bold text-slate-100">Job not found</h2>
          <Link to="/jobs" className="btn-primary mt-4">
            Back to Job Board
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const salaryDisplay =
    job.salaryMin || job.salaryMax
      ? `$${(job.salaryMin || 0).toLocaleString()} - $${(job.salaryMax || 0).toLocaleString()}`
      : 'Competitive Compensation';

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <div className="mx-auto max-w-6xl w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-indigo-400 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Jobs
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main Job Description */}
          <div className="lg:col-span-8 space-y-6">
            <div className="card p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-indigo-400">{job.company?.name}</span>
                    {job.company?.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>
                  <h1 className="mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">{job.title}</h1>
                </div>

                {(!user || user.role === 'jobseeker') && (
                  <div className="flex items-center gap-2.5">
                    <button onClick={handleToggleSave} className="btn-secondary">
                      <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-indigo-400 text-indigo-400' : ''}`} />
                      {isSaved ? 'Saved' : 'Save'}
                    </button>

                    {hasApplied ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-4 py-2.5 text-sm font-bold text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Applied ({application?.aiMatchScore ?? 0}% Match)
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          if (!user) return navigate('/login');
                          setShowApplyModal(true);
                        }}
                        className="btn-primary"
                      >
                        <Send className="h-4 w-4" />
                        Apply Now
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {job.location}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/15 px-3 py-1.5 text-indigo-300 border border-indigo-500/20">
                  <Briefcase className="h-4 w-4" />
                  {job.jobType}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5">
                  <DollarSign className="h-4 w-4 text-slate-400" />
                  {salaryDisplay}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {job.experienceMin} - {job.experienceMax} years experience
                </span>
              </div>

              <div className="mt-8 border-t border-slate-800 pt-6">
                <h2 className="text-base font-bold text-slate-100">Role Overview</h2>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                  {job.description}
                </p>
              </div>

              {job.requirements?.length > 0 && (
                <div className="mt-8 border-t border-slate-800 pt-6">
                  <h2 className="text-base font-bold text-slate-100">Key Requirements</h2>
                  <ul className="mt-3 space-y-2.5">
                    {job.requirements.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-400 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-8 border-t border-slate-800 pt-6">
                <h2 className="text-base font-bold text-slate-100">Required Skills</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {job.skills?.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Company & AI Match Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            {application && (
              <div className="card p-6 border-indigo-500/40 bg-indigo-500/10">
                <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm">
                  <Sparkles className="h-4 w-4" />
                  Your AI Application Estimate
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-white">{application.aiMatchScore}%</span>
                  <span className="rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200">
                    {application.aiMatchDetails?.recommendation}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-300">{application.aiMatchDetails?.explanation}</p>
                {application.aiMatchDetails?.missingSkills?.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-indigo-500/20">
                    <p className="text-[11px] font-bold uppercase text-rose-400">Missing Skills</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {application.aiMatchDetails.missingSkills.map((s) => (
                        <span key={s} className="rounded-md bg-rose-500/15 px-2 py-0.5 text-xs text-rose-300 border border-rose-500/30">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="card p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-700 text-white">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">{job.company?.name}</h3>
                  <p className="text-xs text-slate-400">{job.company?.industry || 'Technology'}</p>
                </div>
              </div>

              {job.company?.description && (
                <p className="mt-4 text-sm text-slate-300 leading-relaxed">{job.company.description}</p>
              )}

              <div className="mt-5 space-y-2.5 border-t border-slate-800 pt-4 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span className="text-slate-500">Location</span>
                  <span className="font-semibold text-slate-200">{job.company?.location || job.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Company Size</span>
                  <span className="font-semibold text-slate-200">{job.company?.size || '51-200'} employees</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Category</span>
                  <span className="font-semibold text-slate-200">{job.category}</span>
                </div>
              </div>

              {job.company?.website && (
                <a
                  href={job.company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary mt-5 w-full text-xs"
                >
                  Visit Company Website
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Apply Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 p-6 shadow-2xl border border-slate-800">
            <h3 className="text-lg font-bold text-slate-100">Apply for {job.title}</h3>
            <p className="mt-1 text-xs text-slate-400">
              Your selected resume will be scored automatically using SmartHire AI matching.
            </p>

            <form onSubmit={handleApplySubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Select Uploaded Resume
                </label>
                {resumes.length > 0 ? (
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="input-field"
                  >
                    {resumes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.originalName} ({r.skills?.length || 0} skills detected)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/15 p-3 text-xs text-amber-200">
                    No PDF resume uploaded yet.{' '}
                    <Link to="/dashboard/resume-ai" className="font-bold underline">
                      Upload a PDF resume
                    </Link>{' '}
                    for an accurate AI match score, or apply using your profile skills.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Cover Letter (Optional)
                </label>
                <textarea
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Briefly highlight why you are a great fit for this role..."
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="btn-secondary"
                  disabled={applying}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={applying}>
                  {applying ? 'Analyzing & Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default JobDetailPage;
