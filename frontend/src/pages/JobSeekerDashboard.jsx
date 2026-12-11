import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  LayoutDashboard,
  RefreshCw,
  Sparkles,
  Trash2,
  UploadCloud,
  UserCircle,
  Compass,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import JobCard from '../components/JobCard';
import ResumeReportView from '../components/ResumeReportView';
import ConfirmDialog from '../components/ConfirmDialog';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/resume-ai', label: 'AI Resume Analysis', icon: BrainCircuit },
  { to: '/dashboard/recommended', label: 'Recommended Jobs', icon: Compass },
  { to: '/dashboard/applications', label: 'My Applications', icon: Briefcase },
  { to: '/dashboard/saved', label: 'Saved Jobs', icon: Bookmark },
  { to: '/dashboard/profile', label: 'My Profile', icon: UserCircle },
];

const STATUS_BADGES = {
  pending: 'bg-slate-800 text-slate-300 border border-slate-700',
  reviewed: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
  shortlisted: 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30',
  interview: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  hired: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  rejected: 'bg-rose-500/15 text-rose-300 border border-rose-500/30',
};

const JobSeekerDashboard = () => {
  const { user, updateUserState } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [latestReport, setLatestReport] = useState(null);
  const [loading, setLoading] = useState(true);

  // Resume Upload State
  const [uploading, setUploading] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Profile State
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    location: user?.location || '',
    headline: user?.headline || '',
    bio: user?.bio || '',
    skills: (user?.skills || []).join(', '),
    experienceYears: user?.experienceYears || 0,
    portfolioUrl: user?.portfolioUrl || '',
    linkedinUrl: user?.linkedinUrl || '',
    githubUrl: user?.githubUrl || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [appRes, savedRes, resumesRes, latestRes] = await Promise.all([
        api.get('/applications/mine'),
        api.get('/jobs/saved/mine'),
        api.get('/resumes/mine'),
        api.get('/resumes/latest'),
      ]);
      setApplications(appRes.data.applications || []);
      setSavedJobs(savedRes.data.jobs || []);
      setResumes(resumesRes.data.resumes || []);
      setLatestReport(latestRes.data.resume || null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        location: user.location || '',
        headline: user.headline || '',
        bio: user.bio || '',
        skills: (user.skills || []).join(', '),
        experienceYears: user.experienceYears || 0,
        portfolioUrl: user.portfolioUrl || '',
        linkedinUrl: user.linkedinUrl || '',
        githubUrl: user.githubUrl || '',
      });
    }
  }, [user]);

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please upload a valid PDF file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);

    setUploading(true);
    try {
      const { data } = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      });
      setLatestReport(data.resume);
      toast.success('Resume parsed and analyzed with AI!');
      await loadDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to analyze resume PDF.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReanalyze = async () => {
    if (!latestReport?._id) return;
    setReanalyzing(true);
    try {
      const { data } = await api.post(`/resumes/${latestReport._id}/reanalyze`);
      setLatestReport(data.resume);
      toast.success('Recommendations refreshed against live jobs.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not refresh recommendations.');
    } finally {
      setReanalyzing(false);
    }
  };

  const handleDeleteResume = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/resumes/${deleteTarget}`);
      toast.success('Resume deleted.');
      setDeleteTarget(null);
      await loadDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete resume.');
    }
  };

  const handleUnsaveJob = async (jobId) => {
    try {
      await api.post(`/jobs/${jobId}/save`);
      setSavedJobs((prev) => prev.filter((j) => j._id !== jobId));
      toast.info('Removed from saved jobs.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unsave job.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      updateUserState(data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOpenResumePdf = async (resumeId) => {
    try {
      const res = await api.get(`/resumes/${resumeId}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      toast.error('Could not open resume PDF.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Job Seeker Workspace" navItems={NAV_ITEMS}>
        <div className="py-24">
          <LoadingSpinner size="lg" label="Loading your workspace..." />
        </div>
      </DashboardLayout>
    );
  }

  const appStatusChart = ['pending', 'reviewed', 'shortlisted', 'interview', 'hired', 'rejected'].map((st) => ({
    status: st.charAt(0).toUpperCase() + st.slice(1),
    count: applications.filter((a) => a.status === st).length,
  }));

  const shortlistedCount = applications.filter((a) =>
    ['shortlisted', 'interview', 'hired'].includes(a.status)
  ).length;

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name?.split(' ')[0] || 'Candidate'}`}
      subtitle="Track applications, analyze your PDF resume with AI, and discover top-matching jobs"
      navItems={NAV_ITEMS}
    >
      <Routes>
        {/* Overview */}
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Applications Sent</p>
                  <p className="mt-2 text-3xl font-extrabold text-white">{applications.length}</p>
                  <p className="mt-1 text-xs text-slate-400">Active job submissions</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Shortlisted / Interview</p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-400">{shortlistedCount}</p>
                  <p className="mt-1 text-xs text-slate-400">Positive recruiter responses</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Saved Jobs</p>
                  <p className="mt-2 text-3xl font-extrabold text-indigo-400">{savedJobs.length}</p>
                  <p className="mt-1 text-xs text-slate-400">Bookmarked for later</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">AI Detected Skills</p>
                  <p className="mt-2 text-3xl font-extrabold text-sky-400">
                    {latestReport?.skills?.length || user?.skills?.length || 0}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {latestReport ? `Quality ${latestReport.resumeQuality?.score || 0}/100` : 'Upload PDF to scan'}
                  </p>
                </div>
              </div>

              {/* CTA Banner if no resume yet */}
              {!latestReport && (
                <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-navy-900 to-indigo-900 p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
                  <div>
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-indigo-300" />
                      Unlock Personalized AI Job Recommendations
                    </h3>
                    <p className="mt-1 text-sm text-indigo-100">
                      Upload your PDF resume to extract skills, uncover skill gaps, and see percentage match scores.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('/dashboard/resume-ai')}
                    className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-navy-900 hover:bg-indigo-50 transition shrink-0"
                  >
                    Launch AI Resume Lab
                  </button>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card p-6">
                  <h3 className="text-base font-bold text-slate-100 mb-4">Application Pipeline</h3>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={appStatusChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f1f5f9', borderRadius: '0.75rem' }}
                        />
                        <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-bold text-slate-100">Top AI Job Matches</h3>
                    <Link to="/dashboard/recommended" className="text-xs font-semibold text-indigo-400 hover:underline">
                      View All
                    </Link>
                  </div>
                  {latestReport?.recommendedJobs?.length > 0 ? (
                    <div className="space-y-3">
                      {latestReport.recommendedJobs.slice(0, 4).map((m) => (
                        <Link
                          key={m.jobId}
                          to={`/jobs/${m.jobId}`}
                          className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 hover:border-indigo-500/40 transition"
                        >
                          <div className="min-w-0 pr-3">
                            <p className="truncate text-sm font-bold text-slate-100">{m.title}</p>
                            <p className="text-xs text-slate-400">{m.company || 'Company'} • {m.recommendation}</p>
                          </div>
                          <span className="rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 text-xs font-extrabold text-indigo-300 shrink-0">
                            {m.matchScore}% Match
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="py-12 text-center text-sm text-slate-500">
                      Upload a PDF resume in AI Resume Analysis to view ranked job matches.
                    </p>
                  )}
                </div>
              </div>
            </div>
          }
        />

        {/* AI Resume Lab */}
        <Route
          path="resume-ai"
          element={
            <div className="space-y-6">
              <div className="card p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                      <BrainCircuit className="h-5 w-5 text-indigo-400" />
                      PDF Resume Upload &amp; AI Analysis
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Upload your PDF resume (max 5MB). Our Python NLP engine extracts skills, education, experience, and
                      calculates TF-IDF job matches.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {latestReport && (
                      <button
                        onClick={handleReanalyze}
                        disabled={reanalyzing}
                        className="btn-secondary text-xs"
                      >
                        <RefreshCw className={`h-4 w-4 ${reanalyzing ? 'animate-spin' : ''}`} />
                        {reanalyzing ? 'Refreshing...' : 'Refresh Job Matches'}
                      </button>
                    )}

                    <label className="btn-primary cursor-pointer text-xs">
                      <UploadCloud className="h-4 w-4" />
                      {uploading ? 'Analyzing PDF...' : 'Upload PDF Resume'}
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleResumeUpload}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {uploading && (
                  <div className="mt-6 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-8">
                    <LoadingSpinner label="Extracting PDF text, running spaCy NLP & TF-IDF similarity matching..." />
                  </div>
                )}

                {resumes.length > 0 && (
                  <div className="mt-5 border-t border-slate-800 pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Uploaded Resumes ({resumes.length})
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {resumes.map((r) => (
                        <div
                          key={r._id}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                            r.isPrimary
                              ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                              : 'border-slate-700 bg-slate-800/70 text-slate-300'
                          }`}
                        >
                          <FileText className="h-4 w-4 text-indigo-400" />
                          <span className="font-semibold">{r.originalName}</span>
                          {r.isPrimary && (
                            <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              Primary
                            </span>
                          )}
                          <button
                            onClick={() => handleOpenResumePdf(r._id)}
                            className="text-indigo-400 hover:underline font-medium"
                          >
                            View PDF
                          </button>
                          <button
                            onClick={() => setDeleteTarget(r._id)}
                            className="text-rose-400 hover:text-rose-300"
                            title="Delete resume"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {latestReport ? (
                <ResumeReportView report={latestReport} />
              ) : (
                <EmptyState
                  icon={UploadCloud}
                  title="No Resume Analyzed Yet"
                  description="Upload your PDF resume above to get a detailed breakdown of extracted skills, missing competencies, and job recommendations."
                />
              )}
            </div>
          }
        />

        {/* Recommended Jobs */}
        <Route
          path="recommended"
          element={
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-100">AI-Recommended Jobs</h2>
                  <p className="text-xs text-slate-400">
                    Personalized rankings based on your latest analyzed resume ({latestReport?.originalName || 'none'}).
                  </p>
                </div>
                {latestReport && (
                  <button onClick={handleReanalyze} disabled={reanalyzing} className="btn-secondary text-xs">
                    <RefreshCw className={`h-4 w-4 ${reanalyzing ? 'animate-spin' : ''}`} />
                    Refresh Recommendations
                  </button>
                )}
              </div>

              {!latestReport ? (
                <EmptyState
                  icon={BrainCircuit}
                  title="Upload a Resume for Recommendations"
                  description="SmartHire matches your skills and resume text against active openings to recommend the highest-fit roles."
                  action={
                    <Link to="/dashboard/resume-ai" className="btn-primary">
                      Go to AI Resume Lab
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {(latestReport.recommendedJobs || []).map((match) => (
                    <div key={match.jobId} className="card p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-indigo-400">{match.company || 'Company'}</p>
                            <Link
                              to={`/jobs/${match.jobId}`}
                              className="text-base font-bold text-slate-100 hover:text-indigo-400"
                            >
                              {match.title}
                            </Link>
                          </div>
                          <span className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-sm font-extrabold text-emerald-300">
                            {match.matchScore}%
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-400">{match.explanation}</p>

                        <div className="mt-4 space-y-2">
                          <div className="flex flex-wrap gap-1.5">
                            {(match.matchedSkills || []).map((s) => (
                              <span
                                key={s}
                                className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300 border border-emerald-500/30"
                              >
                                ✓ {s}
                              </span>
                            ))}
                            {(match.missingSkills || []).map((s) => (
                              <span
                                key={s}
                                className="rounded-md bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300 border border-rose-500/30"
                              >
                                Missing: {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-3">
                        <span className="text-xs font-bold text-indigo-400">{match.recommendation}</span>
                        <Link to={`/jobs/${match.jobId}`} className="btn-primary py-1.5 px-3 text-xs">
                          View &amp; Apply
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          }
        />

        {/* My Applications */}
        <Route
          path="applications"
          element={
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-100">Application Status Tracker</h2>
              {applications.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No Applications Yet"
                  description="Browse open positions and apply with your analyzed resume to start tracking your progress."
                  action={
                    <Link to="/jobs" className="btn-primary">
                      Browse Jobs
                    </Link>
                  }
                />
              ) : (
                <div className="card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-800/70 border-b border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-3.5">Role &amp; Company</th>
                          <th className="px-5 py-3.5">AI Match</th>
                          <th className="px-5 py-3.5">Status</th>
                          <th className="px-5 py-3.5">Applied On</th>
                          <th className="px-5 py-3.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {applications.map((app) => (
                          <tr key={app._id} className="hover:bg-slate-800/40">
                            <td className="px-5 py-4">
                              <p className="font-bold text-slate-100">{app.job?.title || 'Job Removed'}</p>
                              <p className="text-xs text-slate-400">{app.job?.company?.name || 'Company'}</p>
                              {app.recruiterNotes && (
                                <p className="mt-1 text-xs text-indigo-400 italic">Note: {app.recruiterNotes}</p>
                              )}
                            </td>
                            <td className="px-5 py-4">
                              <span className="rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 text-xs font-bold text-indigo-300">
                                {app.aiMatchScore}% ({app.aiMatchDetails?.recommendation || 'Estimated'})
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                                  STATUS_BADGES[app.status] || 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {app.status}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-xs text-slate-400">
                              {new Date(app.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-5 py-4 text-right">
                              {app.job?._id && (
                                <Link
                                  to={`/jobs/${app.job._id}`}
                                  className="text-xs font-semibold text-indigo-400 hover:underline"
                                >
                                  View Job
                                </Link>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          }
        />

        {/* Saved Jobs */}
        <Route
          path="saved"
          element={
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-100">Saved Jobs ({savedJobs.length})</h2>
              {savedJobs.length === 0 ? (
                <EmptyState
                  icon={Bookmark}
                  title="No Saved Jobs"
                  description="Bookmark interesting openings while browsing so you can review and apply later."
                  action={
                    <Link to="/jobs" className="btn-primary">
                      Explore Jobs
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {savedJobs.map((job) => (
                    <JobCard
                      key={job._id}
                      job={job}
                      isSaved={true}
                      onToggleSave={handleUnsaveJob}
                    />
                  ))}
                </div>
              )}
            </div>
          }
        />

        {/* Profile */}
        <Route
          path="profile"
          element={
            <div className="card p-6 max-w-3xl">
              <h2 className="text-lg font-bold text-slate-100">Candidate Profile</h2>
              <p className="mt-1 text-xs text-slate-400">
                Keep your skills and background updated. Uploading a resume automatically enriches your skills.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={profileForm.location}
                      onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Years of Experience
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="40"
                      value={profileForm.experienceYears}
                      onChange={(e) => setProfileForm({ ...profileForm, experienceYears: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Professional Headline
                  </label>
                  <input
                    type="text"
                    value={profileForm.headline}
                    onChange={(e) => setProfileForm({ ...profileForm, headline: e.target.value })}
                    placeholder="e.g. Full Stack MERN Developer"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={profileForm.skills}
                    onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
                    placeholder="React, JavaScript, Node.js, MongoDB"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Bio / Summary
                  </label>
                  <textarea
                    rows={3}
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      LinkedIn URL
                    </label>
                    <input
                      type="url"
                      value={profileForm.linkedinUrl}
                      onChange={(e) => setProfileForm({ ...profileForm, linkedinUrl: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      GitHub URL
                    </label>
                    <input
                      type="url"
                      value={profileForm.githubUrl}
                      onChange={(e) => setProfileForm({ ...profileForm, githubUrl: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Portfolio URL
                    </label>
                    <input
                      type="url"
                      value={profileForm.portfolioUrl}
                      onChange={(e) => setProfileForm({ ...profileForm, portfolioUrl: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button type="submit" disabled={savingProfile} className="btn-primary">
                    <CheckCircle2 className="h-4 w-4" />
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          }
        />
      </Routes>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Resume"
        message="Are you sure you want to delete this uploaded resume and its analysis report?"
        confirmText="Delete Resume"
        onConfirm={handleDeleteResume}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default JobSeekerDashboard;
