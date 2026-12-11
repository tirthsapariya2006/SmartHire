import { Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Cpu,
  GraduationCap,
  Info,
  Sparkles,
  TrendingUp,
  XCircle,
  Lightbulb,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';

const ResumeReportView = ({ report }) => {
  if (!report) return null;

  const topMatch = report.recommendedJobs?.[0];
  const chartData = (report.recommendedJobs || []).slice(0, 6).map((j) => ({
    name: j.title.length > 20 ? `${j.title.slice(0, 18)}…` : j.title,
    score: j.matchScore,
  }));

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';
    if (score >= 60) return 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30';
    if (score >= 40) return 'text-amber-300 bg-amber-500/15 border-amber-500/30';
    return 'text-rose-300 bg-rose-500/15 border-rose-500/30';
  };

  const getBarColor = (score) => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#6366f1';
    if (score >= 40) return '#f59e0b';
    return '#f43f5e';
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Extracted Skills</span>
            <Cpu className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">{report.skills?.length || 0}</p>
          <p className="mt-1 text-xs text-slate-400">Normalized via NLP taxonomy</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Best Job Match</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {topMatch ? `${topMatch.matchScore}%` : '—'}
          </p>
          <p className="mt-1 truncate text-xs text-slate-400">
            {topMatch ? `${topMatch.title} (${topMatch.recommendation})` : 'No active jobs matched'}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Est. Experience</span>
            <Briefcase className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {report.estimatedYearsExperience || 0} yrs
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {report.experience?.length || 0} role entries detected
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Resume Completeness</span>
            <Sparkles className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {report.resumeQuality?.score || 0}/100
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {report.resumeQuality?.wordCount || 0} words • {report.parserEngine || 'PyMuPDF'}
          </p>
        </div>
      </div>

      {/* Methodology Disclaimer Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-xs text-indigo-200">
        <Info className="h-4 w-4 shrink-0 text-indigo-400 mt-0.5" />
        <div>
          <span className="font-bold text-white">Algorithmic Estimate Transparency: </span>
          {report.methodologyNote ||
            'Match scores are calculated algorithmically using spaCy NLP entity/skill extraction (65%), Scikit-learn TF-IDF cosine similarity (25%), and experience alignment (10%). Scores are estimates to guide job discovery and screening.'}
        </div>
      </div>

      {/* Extracted Skills + Match Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="text-base font-bold text-slate-100">Extracted Candidate Skills</h3>
          <p className="mt-1 text-xs text-slate-400">Grouped by technical and domain categories</p>

          {report.categorizedSkills && Object.keys(report.categorizedSkills).length > 0 ? (
            <div className="mt-4 space-y-4">
              {Object.entries(report.categorizedSkills).map(([category, items]) => (
                <div key={category}>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">{category}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-300 border border-indigo-500/30"
                      >
                        <CheckCircle2 className="h-3 w-3 text-indigo-400" />
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(report.skills || []).map((skill) => (
                <span key={skill} className="rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-300">
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <h3 className="text-base font-bold text-slate-100">Top Job Match Comparison</h3>
          <p className="mt-1 text-xs text-slate-400">Estimated compatibility across live SmartHire openings</p>

          {chartData.length > 0 ? (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: '#cbd5e1' }} />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Match Score']}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f1f5f9', borderRadius: '0.75rem' }}
                  />
                  <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={getBarColor(entry.score)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-8 text-sm text-slate-500">No active jobs available to compare.</p>
          )}
        </div>
      </div>

      {/* Education, Experience, Certifications */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-bold text-slate-100">Education</h3>
          </div>
          {report.education?.length > 0 ? (
            <ul className="space-y-3">
              {report.education.map((edu, i) => (
                <li key={i} className="rounded-xl bg-slate-800/60 p-3 border border-slate-700/80">
                  <p className="text-sm font-semibold text-slate-100">{edu.degree}</p>
                  {edu.institution && <p className="text-xs text-slate-400 mt-0.5">{edu.institution}</p>}
                  {edu.year && <p className="text-xs text-indigo-400 font-medium mt-1">{edu.year}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No education entries clearly identified.</p>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Briefcase className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-bold text-slate-100">Work Experience</h3>
          </div>
          {report.experience?.length > 0 ? (
            <ul className="space-y-3">
              {report.experience.map((exp, i) => (
                <li key={i} className="rounded-xl bg-slate-800/60 p-3 border border-slate-700/80">
                  <p className="text-sm font-semibold text-slate-100">{exp.title}</p>
                  {exp.company && <p className="text-xs text-slate-400">{exp.company}</p>}
                  {exp.duration && <p className="text-xs text-indigo-400 font-medium mt-0.5">{exp.duration}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No dated work history blocks detected.</p>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-bold text-slate-100">Certifications &amp; Tips</h3>
          </div>
          {report.certifications?.length > 0 ? (
            <ul className="space-y-2 mb-4">
              {report.certifications.map((cert, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                  <span>{cert}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 mb-4">No certifications detected.</p>
          )}

          {report.resumeQuality?.suggestions?.length > 0 && (
            <div className="border-t border-slate-800 pt-3">
              <p className="flex items-center gap-1.5 text-xs font-bold text-amber-400 mb-2">
                <Lightbulb className="h-3.5 w-3.5" />
                Improvement Suggestions
              </p>
              <ul className="space-y-1.5">
                {report.resumeQuality.suggestions.map((tip, i) => (
                  <li key={i} className="text-xs text-slate-400 leading-relaxed">
                    • {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Recommended Jobs & Skill Gap Breakdown */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-100">AI-Recommended Jobs &amp; Skill Gap Report</h3>
            <p className="text-xs text-slate-400">
              Ranked by combined Skill Overlap (65%), TF-IDF Similarity (25%), and Experience Fit (10%)
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {(report.recommendedJobs || []).map((match) => (
            <div
              key={match.jobId}
              className="rounded-2xl border border-slate-800 p-4 transition hover:border-indigo-500/40 bg-slate-800/40"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/jobs/${match.jobId}`}
                      className="text-base font-bold text-slate-100 hover:text-indigo-400"
                    >
                      {match.title}
                    </Link>
                    <span className="text-xs font-medium text-slate-400">at {match.company || 'Company'}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{match.explanation}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className={`rounded-xl border px-3 py-1.5 text-center ${getScoreColor(match.matchScore)}`}>
                    <span className="block text-lg font-extrabold leading-none">{match.matchScore}%</span>
                    <span className="text-[10px] font-bold uppercase tracking-wide">{match.recommendation}</span>
                  </div>
                  <Link to={`/jobs/${match.jobId}`} className="btn-primary py-2 text-xs">
                    View &amp; Apply
                  </Link>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 border-t border-slate-800 pt-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Matched Skills ({match.matchedSkills?.length || 0})
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {match.matchedSkills?.length > 0 ? (
                      match.matchedSkills.map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300 border border-emerald-500/30"
                        >
                          <CheckCircle2 className="h-3 w-3" /> {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">None matched</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                    Missing / To Learn ({match.missingSkills?.length || 0})
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {match.missingSkills?.length > 0 ? (
                      match.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-0.5 text-xs font-medium text-rose-300 border border-rose-500/30"
                        >
                          <XCircle className="h-3 w-3" /> {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs font-medium text-emerald-400">All listed skills matched!</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ResumeReportView;
