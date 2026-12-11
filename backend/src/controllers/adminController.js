const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Resume = require('../models/Resume');
const ActivityLog = require('../models/ActivityLog');
const { asyncHandler } = require('../middleware/errorHandler');
const { createNotification } = require('../utils/notificationHelper');
const { logActivity } = require('../utils/activityLogger');

// GET /api/admin/overview
const getAdminOverview = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalRecruiters,
    totalJobSeekers,
    totalJobs,
    activeJobs,
    totalApplications,
    totalResumes,
    jobsByCategory,
    applicationsByStatus,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'recruiter' }),
    User.countDocuments({ role: 'jobseeker' }),
    Job.countDocuments(),
    Job.countDocuments({ status: 'active' }),
    Application.countDocuments(),
    Resume.countDocuments(),
    Job.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Application.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    ActivityLog.find().populate('actor', 'name email role').sort({ createdAt: -1 }).limit(15),
  ]);

  res.json({
    success: true,
    overview: {
      totalUsers,
      totalRecruiters,
      totalJobSeekers,
      totalJobs,
      activeJobs,
      totalApplications,
      totalResumes,
    },
    charts: {
      jobsByCategory: jobsByCategory.map((item) => ({ name: item._id || 'Other', count: item.count })),
      applicationsByStatus: applicationsByStatus.map((item) => ({ name: item._id, count: item.count })),
    },
    recentActivity,
  });
});

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const { role, search, status } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'suspended') filter.isActive = false;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { location: regex }];
  }

  const users = await User.find(filter)
    .populate('company', 'name isVerified location')
    .sort({ createdAt: -1 });

  res.json({ success: true, users });
});

// PATCH /api/admin/users/:id/status
const toggleUserStatus = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ success: false, message: 'You cannot suspend your own admin account.' });
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  user.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
  await user.save();

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: user.isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
    targetType: 'User',
    targetId: user._id,
    details: `Admin ${user.isActive ? 'activated' : 'suspended'} ${user.email}`,
  });

  res.json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'suspended'} successfully.`,
    user,
  });
});

// DELETE /api/admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own admin account.' });
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  await Job.deleteMany({ recruiter: user._id });
  await Application.deleteMany({ $or: [{ applicant: user._id }, { recruiter: user._id }] });
  await Company.deleteMany({ owner: user._id });
  await user.deleteOne();

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: 'USER_DELETED',
    targetType: 'User',
    targetId: req.params.id,
    details: `Admin deleted user ${user.email}`,
  });

  res.json({ success: true, message: 'User deleted successfully.' });
});

// GET /api/admin/recruiters
const getRecruiters = asyncHandler(async (req, res) => {
  const recruiters = await User.find({ role: 'recruiter' })
    .populate('company')
    .sort({ createdAt: -1 });

  const jobCounts = await Job.aggregate([
    { $group: { _id: '$recruiter', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(jobCounts.map((j) => [String(j._id), j.count]));

  const enriched = recruiters.map((r) => ({
    ...r.toObject(),
    jobsPosted: countMap.get(String(r._id)) || 0,
  }));

  res.json({ success: true, recruiters: enriched });
});

// PATCH /api/admin/recruiters/:id/verify
const verifyRecruiterCompany = asyncHandler(async (req, res) => {
  const recruiter = await User.findById(req.params.id).populate('company');
  if (!recruiter || recruiter.role !== 'recruiter') {
    return res.status(404).json({ success: false, message: 'Recruiter not found.' });
  }

  if (recruiter.company) {
    const company = await Company.findById(recruiter.company._id);
    if (company) {
      company.isVerified = !company.isVerified;
      await company.save();
    }
  }

  const updated = await User.findById(req.params.id).populate('company');

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: 'COMPANY_VERIFICATION_TOGGLED',
    targetType: 'User',
    targetId: recruiter._id,
    details: `Toggled verification for ${recruiter.company?.name || recruiter.name}`,
  });

  res.json({ success: true, message: 'Recruiter verification updated.', recruiter: updated });
});

// GET /api/admin/jobs
const getAdminJobs = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ title: regex }, { category: regex }, { location: regex }];
  }

  const jobs = await Job.find(filter)
    .populate('company', 'name isVerified')
    .populate('recruiter', 'name email')
    .sort({ createdAt: -1 });

  res.json({ success: true, jobs });
});

// PATCH /api/admin/jobs/:id/status
const updateJobModerationStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  if (!['active', 'closed', 'removed'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value.' });
  }

  const job = await Job.findById(req.params.id);
  if (!job) {
    return res.status(404).json({ success: false, message: 'Job not found.' });
  }

  job.status = status;
  await job.save();

  if (status === 'removed') {
    await createNotification({
      user: job.recruiter,
      title: 'Job Listing Removed by Admin',
      message: `Your job listing "${job.title}" was removed.${reason ? ` Reason: ${reason}` : ''}`,
      type: 'system',
      relatedId: job._id,
    });
  }

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: `JOB_STATUS_${status.toUpperCase()}`,
    targetType: 'Job',
    targetId: job._id,
    details: `Admin set "${job.title}" status to ${status}`,
  });

  res.json({ success: true, message: `Job marked as ${status}.`, job });
});

// GET /api/admin/activity
const getSystemActivity = asyncHandler(async (req, res) => {
  const logs = await ActivityLog.find()
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({ success: true, logs });
});

module.exports = {
  getAdminOverview,
  getUsers,
  toggleUserStatus,
  deleteUser,
  getRecruiters,
  verifyRecruiterCompany,
  getAdminJobs,
  updateJobModerationStatus,
  getSystemActivity,
};
