import { MapPin, Briefcase, DollarSign, Bookmark, ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

const formatSalary = (min, max, currency = 'USD') => {
  if (!min && !max) return 'Competitive';
  const sym = currency === 'INR' ? '₹' : '$';
  const fmt = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : n);
  if (min && max) return `${sym}${fmt(min)} - ${sym}${fmt(max)}`;
  return `${sym}${fmt(min || max)}+`;
};

const JobCard = ({ job, isSaved = false, hasApplied = false, onToggleSave, showSave = true, matchScore = null }) => {
  const companyName = job.company?.name || 'Hiring Company';
  const initials = companyName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="card group flex flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-950/20">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-700 to-indigo-600 text-sm font-bold text-white shadow-sm">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-indigo-400">{companyName}</span>
                {job.company?.isVerified && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" title="Verified Company" />
                )}
              </div>
              <Link
                to={`/jobs/${job._id}`}
                className="mt-0.5 block text-base font-bold text-slate-100 group-hover:text-indigo-400 transition line-clamp-1"
              >
                {job.title}
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {matchScore !== null && (
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                {matchScore}% Match
              </span>
            )}
            {showSave && onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(job._id)}
                className={`rounded-xl p-2 transition ${
                  isSaved
                    ? 'bg-indigo-500/20 text-indigo-300'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title={isSaved ? 'Remove from saved jobs' : 'Save job'}
              >
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-indigo-400' : ''}`} />
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-sm text-slate-400 line-clamp-2 leading-relaxed">{job.description}</p>

        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 font-medium">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 font-medium text-indigo-300 border border-indigo-500/20">
            <Briefcase className="h-3.5 w-3.5" />
            {job.jobType}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 font-medium">
            <DollarSign className="h-3.5 w-3.5 text-slate-400" />
            {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 font-medium">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {job.experienceMin ?? 0}-{job.experienceMax ?? 5} yrs
          </span>
        </div>

        {job.skills?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {job.skills.slice(0, 5).map((skill) => (
              <span
                key={skill}
                className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-300"
              >
                {skill}
              </span>
            ))}
            {job.skills.length > 5 && (
              <span className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
                +{job.skills.length - 5} more
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
        <span className="text-xs text-slate-500">
          {job.applicantsCount || 0} applicant{job.applicantsCount === 1 ? '' : 's'}
        </span>
        <div className="flex items-center gap-2">
          {hasApplied && (
            <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
              Applied
            </span>
          )}
          <Link
            to={`/jobs/${job._id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-400 hover:text-indigo-300"
          >
            View Details
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default JobCard;
