import { useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  Building2,
  CheckCircle2,
  LayoutDashboard,
  ShieldAlert,
  Trash2,
  Users,
  Ban,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Platform Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Manage Users', icon: Users },
  { to: '/admin/recruiters', label: 'Manage Recruiters', icon: Building2 },
  { to: '/admin/jobs', label: 'Moderate Jobs', icon: Briefcase },
  { to: '/admin/activity', label: 'System Activity', icon: Activity },
];

const AdminDashboard = () => {
  const toast = useToast();

  const [overview, setOverview] = useState({});
  const [charts, setCharts] = useState({ jobsByCategory: [], applicationsByStatus: [] });
  const [users, setUsers] = useState([]);
  const [recruiters, setRecruiters] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [deleteUserId, setDeleteUserId] = useState(null);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, usersRes, recRes, jobsRes, actRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/admin/recruiters'),
        api.get('/admin/jobs'),
        api.get('/admin/activity'),
      ]);
      setOverview(ovRes.data.overview || {});
      setCharts(ovRes.data.charts || { jobsByCategory: [], applicationsByStatus: [] });
      setUsers(usersRes.data.users || []);
      setRecruiters(recRes.data.recruiters || []);
      setJobs(jobsRes.data.jobs || []);
      setLogs(actRes.data.logs || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load admin analytics.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleToggleUserStatus = async (user) => {
    try {
      const { data } = await api.patch(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
      toast.success(data.message);
      await loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user.');
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserId) return;
    try {
      await api.delete(`/admin/users/${deleteUserId}`);
      toast.success('User deleted.');
      setDeleteUserId(null);
      await loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete user.');
    }
  };

  const handleToggleRecruiterVerify = async (recruiterId) => {
    try {
      await api.patch(`/admin/recruiters/${recruiterId}/verify`);
      toast.success('Company verification updated.');
      await loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update verification.');
    }
  };

  const handleModerateJob = async (jobId, status) => {
    try {
      await api.patch(`/admin/jobs/${jobId}/status`, {
        status,
        reason: status === 'removed' ? 'Flagged during platform moderation review.' : '',
      });
      toast.success(`Job status updated to ${status}.`);
      await loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update job status.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Admin Control Center" navItems={NAV_ITEMS}>
        <div className="py-24">
          <LoadingSpinner size="lg" label="Loading platform telemetry..." />
        </div>
      </DashboardLayout>
    );
  }

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      return u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <DashboardLayout
      title="Admin Control Center"
      subtitle="Monitor platform growth, moderate listings, and manage users & recruiters"
      navItems={NAV_ITEMS}
    >
      <Routes>
        {/* Overview */}
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Users</p>
                  <p className="mt-2 text-3xl font-extrabold text-white">{overview.totalUsers || 0}</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Job Seekers</p>
                  <p className="mt-2 text-3xl font-extrabold text-indigo-400">{overview.totalJobSeekers || 0}</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Recruiters</p>
                  <p className="mt-2 text-3xl font-extrabold text-sky-400">{overview.totalRecruiters || 0}</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Job Postings</p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-400">{overview.totalJobs || 0}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{overview.activeJobs || 0} active</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Applications</p>
                  <p className="mt-2 text-3xl font-extrabold text-amber-400">{overview.totalApplications || 0}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{overview.totalResumes || 0} resumes scanned</p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card p-6">
                  <h3 className="text-base font-bold text-slate-100 mb-4">Jobs by Category</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={charts.jobsByCategory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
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
                  <h3 className="text-base font-bold text-slate-100 mb-4">Applications by Status</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={charts.applicationsByStatus}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f1f5f9', borderRadius: '0.75rem' }}
                        />
                        <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-base font-bold text-slate-100 mb-4">Recent System Activity</h3>
                <div className="space-y-2.5">
                  {logs.slice(0, 6).map((log) => (
                    <div key={log._id} className="flex items-center justify-between rounded-xl bg-slate-800/60 border border-slate-800 px-4 py-2.5 text-xs">
                      <div>
                        <span className="font-bold text-indigo-400 mr-2">{log.action}</span>
                        <span className="text-slate-300">{log.details}</span>
                      </div>
                      <span className="text-slate-500 shrink-0">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          }
        />

        {/* Manage Users */}
        <Route
          path="users"
          element={
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-100">Manage Platform Users ({filteredUsers.length})</h2>
                <div className="flex gap-2.5">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name or email..."
                    className="input-field w-56 py-2 text-xs"
                  />
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="input-field w-auto py-2 text-xs"
                  >
                    <option value="all">All Roles</option>
                    <option value="jobseeker">Job Seekers</option>
                    <option value="recruiter">Recruiters</option>
                    <option value="admin">Admins</option>
                  </select>
                </div>
              </div>

              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-800/70 border-b border-slate-800 text-xs font-bold uppercase text-slate-400">
                      <tr>
                        <th className="px-5 py-3.5">User</th>
                        <th className="px-5 py-3.5">Role</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Joined</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredUsers.map((u) => (
                        <tr key={u._id} className="hover:bg-slate-800/40">
                          <td className="px-5 py-3.5">
                            <p className="font-bold text-slate-100">{u.name}</p>
                            <p className="text-xs text-slate-400">{u.email}</p>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 text-xs font-bold capitalize text-indigo-300">
                              {u.role}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                u.isActive ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                              }`}
                            >
                              {u.isActive ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-400">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-3.5 text-right space-x-2">
                            {u.role !== 'admin' && (
                              <>
                                <button
                                  onClick={() => handleToggleUserStatus(u)}
                                  className="btn-secondary py-1 px-2.5 text-xs"
                                >
                                  {u.isActive ? 'Suspend' : 'Activate'}
                                </button>
                                <button
                                  onClick={() => setDeleteUserId(u._id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          }
        />

        {/* Manage Recruiters */}
        <Route
          path="recruiters"
          element={
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-100">Recruiters &amp; Company Verification</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {recruiters.map((r) => (
                  <div key={r._id} className="card p-5 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-100">{r.company?.name || 'No Company'}</h3>
                        {r.company?.isVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Verified
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                            Unverified
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-300">
                        Recruiter: <span className="font-semibold text-white">{r.name}</span> ({r.email})
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {r.company?.industry || 'Technology'} • {r.jobsPosted || 0} jobs posted
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggleRecruiterVerify(r._id)}
                      className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                    >
                      {r.company?.isVerified ? 'Unverify' : 'Verify'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          }
        />

        {/* Moderate Jobs */}
        <Route
          path="jobs"
          element={
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-100">Job Listings Moderation ({jobs.length})</h2>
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
                              : job.status === 'removed'
                                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {job.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {job.company?.name} • Posted by {job.recruiter?.name} ({job.recruiter?.email}) • {job.location}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {job.status !== 'active' && (
                        <button
                          onClick={() => handleModerateJob(job._id, 'active')}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          Restore Active
                        </button>
                      )}
                      {job.status !== 'removed' && (
                        <button
                          onClick={() => handleModerateJob(job._id, 'removed')}
                          className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Remove Listing
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          }
        />

        {/* System Activity */}
        <Route
          path="activity"
          element={
            <div className="card p-6">
              <div className="flex items-center gap-2 mb-4">
                <ShieldAlert className="h-5 w-5 text-indigo-400" />
                <h2 className="text-lg font-bold text-slate-100">System Activity Audit Log</h2>
              </div>
              <div className="space-y-2.5">
                {logs.map((log) => (
                  <div
                    key={log._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-800/50 px-4 py-3 text-xs"
                  >
                    <div>
                      <span className="rounded bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 font-bold text-indigo-300 mr-2">
                        {log.action}
                      </span>
                      <span className="font-medium text-slate-200">{log.details}</span>
                      {log.actor && (
                        <span className="ml-2 text-slate-400">
                          ({log.actor.name} • {log.actorRole})
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500 shrink-0">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          }
        />
      </Routes>

      <ConfirmDialog
        open={Boolean(deleteUserId)}
        title="Delete User Account"
        message="Are you sure you want to permanently delete this user and all their associated jobs or applications?"
        confirmText="Delete User"
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteUserId(null)}
      />
    </DashboardLayout>
  );
};

export default AdminDashboard;
