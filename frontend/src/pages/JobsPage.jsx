import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, MapPin, Search, SlidersHorizontal, Briefcase, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import JobCard from '../components/JobCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const CATEGORIES = [
  'All',
  'Software Engineering',
  'AI & Data Science',
  'Frontend Development',
  'Backend Engineering',
  'Cloud & DevOps',
  'Mobile Development',
  'Design & Product',
  'Testing & Security',
];

const JOB_TYPES = ['All', 'Full-time', 'Remote', 'Part-time', 'Contract', 'Internship'];

const JobsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    location: searchParams.get('location') || '',
    category: searchParams.get('category') || 'All',
    jobType: searchParams.get('jobType') || 'All',
    skill: searchParams.get('skill') || '',
    experienceMax: searchParams.get('experienceMax') || '',
    salaryMin: searchParams.get('salaryMin') || '',
    sort: searchParams.get('sort') || 'newest',
  });

  const [jobs, setJobs] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [appliedIds, setAppliedIds] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const fetchJobs = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const params = { page, limit: 9, sort: filters.sort };
        if (filters.q.trim()) params.q = filters.q.trim();
        if (filters.location.trim()) params.location = filters.location.trim();
        if (filters.category !== 'All') params.category = filters.category;
        if (filters.jobType !== 'All') params.jobType = filters.jobType;
        if (filters.skill.trim()) params.skill = filters.skill.trim();
        if (filters.experienceMax !== '') params.experienceMax = filters.experienceMax;
        if (filters.salaryMin !== '') params.salaryMin = filters.salaryMin;

        const { data } = await api.get('/jobs', { params });
        setJobs(data.jobs || []);
        setSavedIds(data.savedJobIds || []);
        setAppliedIds(data.appliedJobIds || []);
        setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load job listings.');
      } finally {
        setLoading(false);
      }
    },
    [filters, toast]
  );

  useEffect(() => {
    fetchJobs(1);
  }, [fetchJobs]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const nextParams = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== 'All' && v !== 'newest') nextParams[k] = v;
    });
    setSearchParams(nextParams);
    fetchJobs(1);
  };

  const resetFilters = () => {
    setFilters({
      q: '',
      location: '',
      category: 'All',
      jobType: 'All',
      skill: '',
      experienceMax: '',
      salaryMin: '',
      sort: 'newest',
    });
    setSearchParams({});
  };

  const handleToggleSave = async (jobId) => {
    if (!user) {
      toast.info('Please sign in as a Job Seeker to save jobs.');
      return;
    }
    if (user.role !== 'jobseeker') {
      toast.info('Only Job Seeker accounts can bookmark jobs.');
      return;
    }
    try {
      const { data } = await api.post(`/jobs/${jobId}/save`);
      if (data.saved) {
        setSavedIds((prev) => [...prev, jobId]);
        toast.success('Job saved to your dashboard.');
      } else {
        setSavedIds((prev) => prev.filter((id) => id !== jobId));
        toast.info('Removed from saved jobs.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update saved job.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <div className="border-b border-slate-800 bg-gradient-to-br from-slate-950 via-navy-900 to-slate-900 py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-extrabold sm:text-3xl">Explore Open Opportunities</h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Search by title, company, location, category, or technical skill.
          </p>

          <form
            onSubmit={handleSearchSubmit}
            className="mt-6 grid gap-3 rounded-2xl border border-slate-700/80 bg-slate-900 p-3 shadow-xl md:grid-cols-12"
          >
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-800 px-3 md:col-span-5">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                placeholder="Job title, company, or keyword..."
                className="w-full bg-transparent py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-800 px-3 md:col-span-3">
              <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                placeholder="City, Country, or Remote"
                className="w-full bg-transparent py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-800 px-3 md:col-span-2">
              <Filter className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={filters.skill}
                onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
                placeholder="Skill (e.g. React)"
                className="w-full bg-transparent py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
              />
            </div>
            <button type="submit" className="btn-primary md:col-span-2">
              Find Jobs
            </button>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-7xl w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Sidebar Filters */}
          <aside className="lg:col-span-3">
            <div className="card p-5 space-y-5 sticky top-24">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="flex items-center gap-2 text-sm font-bold text-slate-100">
                  <SlidersHorizontal className="h-4 w-4 text-indigo-400" />
                  Filters
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Category
                </label>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="input-field"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Job Type
                </label>
                <select
                  value={filters.jobType}
                  onChange={(e) => setFilters({ ...filters, jobType: e.target.value })}
                  className="input-field"
                >
                  {JOB_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Max Required Experience
                </label>
                <select
                  value={filters.experienceMax}
                  onChange={(e) => setFilters({ ...filters, experienceMax: e.target.value })}
                  className="input-field"
                >
                  <option value="">Any Experience</option>
                  <option value="0">Fresher (0 yrs)</option>
                  <option value="1">Up to 1 year</option>
                  <option value="3">Up to 3 years</option>
                  <option value="5">Up to 5 years</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Minimum Salary (USD/yr)
                </label>
                <select
                  value={filters.salaryMin}
                  onChange={(e) => setFilters({ ...filters, salaryMin: e.target.value })}
                  className="input-field"
                >
                  <option value="">Any Salary</option>
                  <option value="40000">$40,000+</option>
                  <option value="70000">$70,000+</option>
                  <option value="100000">$100,000+</option>
                  <option value="130000">$130,000+</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Sort By
                </label>
                <select
                  value={filters.sort}
                  onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                  className="input-field"
                >
                  <option value="newest">Newest First</option>
                  <option value="salary_desc">Highest Salary</option>
                  <option value="experience_asc">Lowest Experience</option>
                  <option value="popular">Most Popular</option>
                </select>
              </div>
            </div>
          </aside>

          {/* Job Grid */}
          <main className="lg:col-span-9">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-slate-400">
                Showing <span className="font-bold text-slate-100">{jobs.length}</span> of{' '}
                <span className="font-bold text-slate-100">{pagination.total}</span> active jobs
              </p>
            </div>

            {loading ? (
              <div className="py-20">
                <LoadingSpinner label="Searching jobs..." />
              </div>
            ) : jobs.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No matching jobs found"
                description="Try clearing some filters or searching for broader skills and locations."
                action={
                  <button onClick={resetFilters} className="btn-primary">
                    Reset All Filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="grid gap-5 md:grid-cols-2">
                  {jobs.map((job) => (
                    <JobCard
                      key={job._id}
                      job={job}
                      isSaved={savedIds.includes(job._id)}
                      hasApplied={appliedIds.includes(job._id)}
                      onToggleSave={handleToggleSave}
                      showSave={!user || user.role === 'jobseeker'}
                    />
                  ))}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        onClick={() => fetchJobs(pageNum)}
                        className={`h-9 w-9 rounded-xl text-sm font-semibold transition ${
                          pageNum === pagination.page
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default JobsPage;
