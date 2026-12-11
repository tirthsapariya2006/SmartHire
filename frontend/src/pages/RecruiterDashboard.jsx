import { useCallback, useEffect, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Edit3,
  FileText,
  LayoutDashboard,
  PlusCircle,
  Sparkles,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const NAV_ITEMS = [
  { to: '/recruiter', label: 'Overview & Analytics', icon: LayoutDashboard, end: true },
  { to: '/recruiter/post-job', label: 'Post New Job', icon: PlusCircle },
  { to: '/recruiter/jobs', label: 'Manage Jobs', icon: Briefcase },
  { to: '/recruiter/applicants', label: 'Applicants & AI Scores', icon: Users },
  { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
];

const CATEGORIES = [
  'Software Engineering',
  'AI & Data Science',
  'Frontend Development',
  'Backend Engineering',
  'Cloud & DevOps',
  'Mobile Development',
  'Design & Product',
  'Testing & Security',
];

const JOB_TYPES = ['Full-time', 'Remote', 'Part-time', 'Contract', 'Internship'];
const CHART_COLORS = ['#64748b', '#0ea5e9', '#4f46e5', '#f59e0b', '#10b981', '#f43f5e'];

const EMPTY_JOB = {
  title: '',
  category: 'Software Engineering',
  location: '',
  jobType: 'Full-time',
  experienceMin: 0,
  experienceMax: 3,
  salaryMin: 60000,
  salaryMax: 100000,
  description: '',
  requirements: '',
  skills: '',
};

const RecruiterDashboard = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [analytics, setAnalytics] = useState({ totalApplications: 0, avgMatchScore: 0, statusCounts: {} });
  const [company, setCompany] = useState({
    name: '',
    industry: 'Technology',
    website: '',
    location: '',
    size: '11-50',
    description: '',
  });
  const [loading, setLoading] = useState(true);

  // Job Create/Edit State
  const [jobForm, setJobForm] = useState(EMPTY_JOB);
  const [editingJobId, setEditingJobId] = useState(null);
  const [savingJob, setSavingJob] = useState(false);
  const [deleteJobId, setDeleteJobId] = useState(null);

  // Applicant Filters
  const [appFilterJob, setAppFilterJob] = useState('all');
  const [appFilterStatus, setAppFilterStatus] = useState('all');
  const [savingCompany, setSavingCompany] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes, compRes] = await Promise.all([
        api.get('/jobs/recruiter/mine'),
        api.get('/applications/recruiter'),
        api.get('/companies/mine'),
      ]);
      setJobs(jobsRes.data.jobs || []);
      setApplications(appsRes.data.applications || []);
      setAnalytics(appsRes.data.analytics || { totalApplications: 0, avgMatchScore: 0, statusCounts: {} });
      if (compRes.data.company) {
        setCompany({
          name: compRes.data.company.name || '',
          industry: compRes.data.company.industry || 'Technology',
          website: compRes.data.company.website || '',
          location: compRes.data.company.location || '',
          size: compRes.data.company.size || '11-50',
          description: compRes.data.company.description || '',
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load recruiter dashboard.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    if (!jobForm.skills.trim()) {
      toast.error('Please enter at least one required skill.');
      return;
    }

    setSavingJob(true);
    try {
      const payload = {
        ...jobForm,
        experienceMin: Number(jobForm.experienceMin),
        experienceMax: Number(jobForm.experienceMax),
        salaryMin: Number(jobForm.salaryMin),
        salaryMax: Number(jobForm.salaryMax),
      };

      if (editingJobId) {
        await api.put(`/jobs/${editingJobId}`, payload);
        toast.success('Job posting updated.');
      } else {
        await api.post('/jobs', payload);
        toast.success('New job posted successfully!');
      }
      setJobForm(EMPTY_JOB);
      setEditingJobId(null);
      await loadData();
      navigate('/recruiter/jobs');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save job posting.');
    } finally {
      setSavingJob(false);
    }
  };

  const handleEditJob = (job) => {
    setEditingJobId(job._id);
    setJobForm({
      title: job.title || '',
      category: job.category || 'Software Engineering',
      location: job.location || '',
      jobType: job.jobType || 'Full-time',
      experienceMin: job.experienceMin ?? 0,
      experienceMax: job.experienceMax ?? 5,
      salaryMin: job.salaryMin ?? 0,
      salaryMax: job.salaryMax ?? 0,
      description: job.description || '',
      requirements: (job.requirements || []).join('\n'),
      skills: (job.skills || []).join(', '),
    });
    navigate('/recruiter/post-job');
  };

  const handleDeleteJob = async () => {
    if (!deleteJobId) return;
    try {
      await api.delete(`/jobs/${deleteJobId}`);
      toast.success('Job deleted.');
      setDeleteJobId(null);
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete job.');
    }
  };

  const handleToggleJobStatus = async (job) => {
    const nextStatus = job.status === 'active' ? 'closed' : 'active';
    try {
      await api.put(`/jobs/${job._id}`, { status: nextStatus });
      toast.info(`Job marked as ${nextStatus}.`);
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update status.');
    }
  };

  const handleUpdateApplicationStatus = async (appId, status) => {
    try {
      await api.put(`/applications/${appId}/status`, { status });
      toast.success(`Candidate marked as ${status}.`);
      setApplications((prev) => prev.map((a) => (a._id === appId ? { ...a, status } : a)));
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update candidate status.');
    }
  };

  const handleViewResumePdf = async (resumeId) => {
    try {
      const res = await api.get(`/resumes/${resumeId}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      toast.error('Could not load applicant PDF resume.');
    }
  };

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      await api.put('/companies/mine', company);
      toast.success('Company profile saved.');
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save company profile.');
    } finally {
      setSavingCompany(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Recruiter Portal" navItems={NAV_ITEMS}>
        <div className="py-24">
          <LoadingSpinner size="lg" label="Loading recruiter analytics..." />
        </div>
      </DashboardLayout>
    );
  }

  const filteredApps = applications.filter((a) => {
    if (appFilterJob !== 'all' && a.job?._id !== appFilterJob) return false;
    if (appFilterStatus !== 'all' && a.status !== appFilterStatus) return false;
    return true;
  });

  const statusChartData = Object.entries(analytics.statusCounts || {}).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }));

  const jobsChartData = jobs.slice(0, 6).map((j) => ({
    name: j.title.length > 18 ? `${j.title.slice(0, 16)}…` : j.title,
    applicants: j.applicantsCount || 0,
  }));

  return (
    <DashboardLayout
      title={company.name || 'Recruiter Portal'}
      subtitle="Post roles, review AI-scored applicants, and track recruitment analytics"
      navItems={NAV_ITEMS}
    >
      <Routes>
        {/* Overview & Analytics */}
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Job Postings</p>
                  <p className="mt-2 text-3xl font-extrabold text-white">
                    {jobs.filter((j) => j.status === 'active').length}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{jobs.length} total posted</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Applicants</p>
                  <p className="mt-2 text-3xl font-extrabold text-indigo-400">{analytics.totalApplications}</p>
                  <p className="mt-1 text-xs text-slate-400">Across all your listings</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Avg AI Match Score</p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-400">{analytics.avgMatchScore}%</p>
                  <p className="mt-1 text-xs text-slate-400">NLP + TF-IDF estimate</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Shortlisted / Hired</p>
                  <p className="mt-2 text-3xl font-extrabold text-sky-400">
                    {(analytics.statusCounts?.shortlisted || 0) +
                      (analytics.statusCounts?.interview || 0) +
                      (analytics.statusCounts?.hired || 0)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Candidates advancing</p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card p-6">
                  <h3 className="text-base font-bold text-slate-100 mb-4">Applicants per Job Posting</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={jobsChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f1f5f9', borderRadius: '0.75rem' }}
                        />
                        <Bar dataKey="applicants" fill="#6366f1" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card p-6">
                  <h3 className="text-base font-bold text-slate-100 mb-4">Hiring Funnel Breakdown</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusChartData.filter((d) => d.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={85}
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {statusChartData.map((_, idx) => (
                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f1f5f9', borderRadius: '0.75rem' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          }
        />

        {/* Post / Edit Job */}
        <Route
          path="post-job"
          element={
            <div className="card p-6 max-w-3xl">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-100">
                    {editingJobId ? 'Edit Job Posting' : 'Post a New Job Opening'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Required skills and descriptions power SmartHire’s AI candidate matching scores.
                  </p>
                </div>
                {editingJobId && (
                  <button
                    onClick={() => {
                      setEditingJobId(null);
                      setJobForm(EMPTY_JOB);
                    }}
                    className="btn-secondary text-xs"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleJobSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Job Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={jobForm.title}
                      onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                      placeholder="e.g. Full Stack Developer"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Category *
                    </label>
                    <select
                      value={jobForm.category}
                      onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}
                      className="input-field"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Location *
                    </label>
                    <input
                      type="text"
                      required
                      value={jobForm.location}
                      onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                      placeholder="Bengaluru / Remote"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Job Type
                    </label>
                    <select
                      value={jobForm.jobType}
                      onChange={(e) => setJobForm({ ...jobForm, jobType: e.target.value })}
                      className="input-field"
                    >
                      {JOB_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Min Exp (yrs)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={jobForm.experienceMin}
                      onChange={(e) => setJobForm({ ...jobForm, experienceMin: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Max Exp (yrs)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={jobForm.experienceMax}
                      onChange={(e) => setJobForm({ ...jobForm, experienceMax: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Min Salary ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={jobForm.salaryMin}
                      onChange={(e) => setJobForm({ ...jobForm, salaryMin: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Max Salary ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={jobForm.salaryMax}
                      onChange={(e) => setJobForm({ ...jobForm, salaryMax: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Required Skills (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobForm.skills}
                    onChange={(e) => setJobForm({ ...jobForm, skills: e.target.value })}
                    placeholder="React, JavaScript, Node.js, MongoDB, Docker, AWS"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Job Description *
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={20}
                    value={jobForm.description}
                    onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                    placeholder="Describe responsibilities, tech stack, and team collaboration..."
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Requirements (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={jobForm.requirements}
                    onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })}
                    placeholder="2+ years building React applications&#10;Experience with REST APIs and MongoDB"
                    className="input-field"
                  />
                </div>

                <div className="pt-2">
                  <button type="submit" disabled={savingJob} className="btn-primary">
                    {savingJob ? 'Publishing...' : editingJobId ? 'Update Job Posting' : 'Publish Job Posting'}
                  </button>
                </div>
              </form>
            </div>
          }
        />

        {/* Manage Jobs */}
        <Route
          path="jobs"
          element={
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-100">Your Job Postings ({jobs.length})</h2>
                <button
                  onClick={() => {
                    setEditingJobId(null);
                    setJobForm(EMPTY_JOB);
                    navigate('/recruiter/post-job');
                  }}
                  className="btn-primary text-xs"
                >
                  <PlusCircle className="h-4 w-4" />
                  Post New Job
                </button>
              </div>

              {jobs.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No Jobs Posted Yet"
                  description="Create your first job opening to start receiving AI-scored applications."
                  action={
                    <button onClick={() => navigate('/recruiter/post-job')} className="btn-primary">
                      Post Your First Job
                    </button>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {jobs.map((job) => (
                    <div
                      key={job._id}
                      className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-100">{job.title}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              job.status === 'active'
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                          >
                            {job.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {job.location} • {job.jobType} • {job.applicantsCount || 0} applicants
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {job.skills?.slice(0, 6).map((s) => (
                            <span key={s} className="rounded bg-slate-800 border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleToggleJobStatus(job)}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          {job.status === 'active' ? 'Close' : 'Reopen'}
                        </button>
                        <button
                          onClick={() => handleEditJob(job)}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteJobId(job._id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          }
        />

        {/* Applicants & AI Scores */}
        <Route
          path="applicants"
          element={
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-100">Applicants &amp; AI Match Ranking</h2>
                  <p className="text-xs text-slate-400">
                    Candidates are automatically sorted by AI compatibility score (estimated via NLP &amp; TF-IDF).
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <select
                    value={appFilterJob}
                    onChange={(e) => setAppFilterJob(e.target.value)}
                    className="input-field w-auto py-2 text-xs"
                  >
                    <option value="all">All Jobs</option>
                    {jobs.map((j) => (
                      <option key={j._id} value={j._id}>
                        {j.title}
                      </option>
                    ))}
                  </select>

                  <select
                    value={appFilterStatus}
                    onChange={(e) => setAppFilterStatus(e.target.value)}
                    className="input-field w-auto py-2 text-xs"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview">Interview</option>
                    <option value="hired">Hired</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {filteredApps.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No Applicants Found"
                  description="When candidates apply to your open jobs, their resumes and AI match scores appear here."
                />
              ) : (
                <div className="space-y-4">
                  {filteredApps.map((app) => (
                    <div key={app._id} className="card p-5 space-y-4">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-base font-bold text-slate-100">{app.applicant?.name}</h3>
                            <span className="rounded-lg bg-indigo-500/15 px-2.5 py-0.5 text-xs font-bold text-indigo-300 border border-indigo-500/30">
                              <Sparkles className="inline h-3 w-3 mr-1" />
                              {app.aiMatchScore}% Match ({app.aiMatchDetails?.recommendation || 'Estimated'})
                            </span>
                            <span className="rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-xs font-bold capitalize text-slate-300">
                              {app.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            Applied for <span className="font-semibold text-slate-200">{app.job?.title}</span> •{' '}
                            {app.applicant?.email} • {app.applicant?.location || 'Location N/A'}
                          </p>
                          {app.aiMatchDetails?.explanation && (
                            <p className="mt-1.5 text-xs text-slate-400">{app.aiMatchDetails.explanation}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {app.resume?._id && (
                            <button
                              onClick={() => handleViewResumePdf(app.resume._id)}
                              className="btn-secondary py-1.5 px-3 text-xs"
                            >
                              <FileText className="h-3.5 w-3.5 text-indigo-400" />
                              View PDF Resume
                            </button>
                          )}
                          <button
                            onClick={() => handleUpdateApplicationStatus(app._id, 'shortlisted')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Shortlist
                          </button>
                          <button
                            onClick={() => handleUpdateApplicationStatus(app._id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                          <select
                            value={app.status}
                            onChange={(e) => handleUpdateApplicationStatus(app._id, e.target.value)}
                            className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200"
                          >
                            <option value="pending">Pending</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="interview">Interview</option>
                            <option value="hired">Hired</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 border-t border-slate-800 pt-3">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-emerald-400">Matched Skills</span>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {(app.aiMatchDetails?.matchedSkills || []).map((s) => (
                              <span key={s} className="rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] text-emerald-300">
                                {s}
                              </span>
                            ))}
                            {!app.aiMatchDetails?.matchedSkills?.length && (
                              <span className="text-xs text-slate-500">None detected</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-[11px] font-bold uppercase text-rose-400">Missing Skills</span>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {(app.aiMatchDetails?.missingSkills || []).map((s) => (
                              <span key={s} className="rounded bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[11px] text-rose-300">
                                {s}
                              </span>
                            ))}
                            {!app.aiMatchDetails?.missingSkills?.length && (
                              <span className="text-xs text-emerald-400">All listed skills present</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {app.coverLetter && (
                        <div className="rounded-xl bg-slate-800/60 p-3 text-xs text-slate-300 border border-slate-700/80">
                          <span className="font-bold text-slate-200">Cover Letter: </span>
                          {app.coverLetter}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          }
        />

        {/* Company Profile */}
        <Route
          path="company"
          element={
            <div className="card p-6 max-w-2xl">
              <h2 className="text-lg font-bold text-slate-100">Company Profile</h2>
              <p className="mt-1 text-xs text-slate-400">
                Displayed alongside all your job listings to attract qualified candidates.
              </p>

              <form onSubmit={handleSaveCompany} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={company.name}
                    onChange={(e) => setCompany({ ...company, name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Industry
                    </label>
                    <input
                      type="text"
                      value={company.industry}
                      onChange={(e) => setCompany({ ...company, industry: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Company Size
                    </label>
                    <select
                      value={company.size}
                      onChange={(e) => setCompany({ ...company, size: e.target.value })}
                      className="input-field"
                    >
                      {['1-10', '11-50', '51-200', '201-500', '500+'].map((sz) => (
                        <option key={sz} value={sz}>
                          {sz} employees
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Headquarters / Location
                    </label>
                    <input
                      type="text"
                      value={company.location}
                      onChange={(e) => setCompany({ ...company, location: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Website URL
                    </label>
                    <input
                      type="url"
                      value={company.website}
                      onChange={(e) => setCompany({ ...company, website: e.target.value })}
                      placeholder="https://company.com"
                      className="input-field"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    About Company
                  </label>
                  <textarea
                    rows={4}
                    value={company.description}
                    onChange={(e) => setCompany({ ...company, description: e.target.value })}
                    className="input-field"
                  />
                </div>
                <button type="submit" disabled={savingCompany} className="btn-primary">
                  {savingCompany ? 'Saving...' : 'Save Company Profile'}
                </button>
              </form>
            </div>
          }
        />
      </Routes>

      <ConfirmDialog
        open={Boolean(deleteJobId)}
        title="Delete Job Posting"
        message="Deleting this job will also remove all associated applications. This cannot be undone."
        confirmText="Delete Job"
        onConfirm={handleDeleteJob}
        onCancel={() => setDeleteJobId(null)}
      />
    </DashboardLayout>
  );
};

export default RecruiterDashboard;
