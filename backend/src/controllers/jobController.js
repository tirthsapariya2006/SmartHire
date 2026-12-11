const { validationResult } = require('express-validator');
const Job = require('../models/Job');
const Company = require('../models/Company');
const User = require('../models/User');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const { asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');

// GET /api/jobs/stats/public
const getPublicStats = asyncHandler(async (req, res) => {
  const [activeJobs, companiesCount, jobSeekersCount, applicationsCount, featuredJobs, categories] =
    await Promise.all([
      Job.countDocuments({ status: 'active' }),
      Company.countDocuments(),
      User.countDocuments({ role: 'jobseeker', isActive: true }),
      Application.countDocuments(),
      Job.find({ status: 'active' })
        .sort({ featured: -1, createdAt: -1 })
        .limit(6)
        .populate('company', 'name location industry logoUrl isVerified'),
      Job.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
    ]);

  res.json({
    success: true,
    stats: {
      activeJobs,
      companies: companiesCount,
      jobSeekers: jobSeekersCount,
      applications: applicationsCount,
    },
    featuredJobs,
    categories: categories.map((c) => ({ name: c._id, count: c.count })),
  });
});

// GET /api/jobs
const getJobs = asyncHandler(async (req, res) => {
  const {
    q,
    title,
    company,
    location,
    category,
    skill,
    jobType,
    experienceMax,
    salaryMin,
    featured,
    page = 1,
    limit = 12,
    sort = 'newest',
  } = req.query;

  const filter = { status: 'active' };
  const andConditions = [];

  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingCompanies = await Company.find({ name: regex }).select('_id');
    const companyIds = matchingCompanies.map((c) => c._id);
    andConditions.push({
      $or: [
        { title: regex },
        { description: regex },
        { category: regex },
        { location: regex },
        { skills: regex },
        ...(companyIds.length ? [{ company: { $in: companyIds } }] : []),
      ],
    });
  }

  if (title && title.trim()) {
    andConditions.push({ title: new RegExp(title.trim(), 'i') });
  }

  if (company && company.trim()) {
    const matchingCompanies = await Company.find({ name: new RegExp(company.trim(), 'i') }).select('_id');
    andConditions.push({ company: { $in: matchingCompanies.map((c) => c._id) } });
  }

  if (location && location.trim()) {
    andConditions.push({ location: new RegExp(location.trim(), 'i') });
  }

  if (category && category.trim() && category !== 'All') {
    andConditions.push({ category: new RegExp(`^${category.trim()}$`, 'i') });
  }

  if (skill && skill.trim()) {
    andConditions.push({ skills: new RegExp(skill.trim(), 'i') });
  }

  if (jobType && jobType.trim() && jobType !== 'All') {
    andConditions.push({ jobType });
  }

  if (experienceMax !== undefined && experienceMax !== '') {
    const maxExp = Number(experienceMax);
    if (!Number.isNaN(maxExp)) {
      andConditions.push({ experienceMin: { $lte: maxExp } });
    }
  }

  if (salaryMin !== undefined && salaryMin !== '') {
    const minSal = Number(salaryMin);
    if (!Number.isNaN(minSal) && minSal > 0) {
      andConditions.push({
        $or: [{ salaryMax: { $gte: minSal } }, { salaryMin: { $gte: minSal } }],
      });
    }
  }

  if (featured === 'true') {
    andConditions.push({ featured: true });
  }

  if (andConditions.length > 0) {
    filter.$and = andConditions;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  let sortOption = { createdAt: -1 };
  if (sort === 'salary_desc') sortOption = { salaryMax: -1, createdAt: -1 };
  if (sort === 'experience_asc') sortOption = { experienceMin: 1, createdAt: -1 };
  if (sort === 'popular') sortOption = { applicantsCount: -1, createdAt: -1 };

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('company', 'name location industry size logoUrl isVerified')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Job.countDocuments(filter),
  ]);

  let savedJobIds = [];
  let appliedJobIds = [];
  if (req.user) {
    const [saved, applied] = await Promise.all([
      SavedJob.find({ user: req.user._id }).select('job'),
      Application.find({ applicant: req.user._id }).select('job'),
    ]);
    savedJobIds = saved.map((s) => String(s.job));
    appliedJobIds = applied.map((a) => String(a.job));
  }

  res.json({
    success: true,
    jobs,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
    savedJobIds,
    appliedJobIds,
  });
});

// GET /api/jobs/recruiter/mine
const getRecruiterJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiter: req.user._id })
    .populate('company', 'name location industry logoUrl')
    .sort({ createdAt: -1 });

  res.json({ success: true, jobs });
});

// GET /api/jobs/:id
const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id)
    .populate('company', 'name industry website location size description logoUrl isVerified')
    .populate('recruiter', 'name email headline');

  if (!job || job.status === 'removed') {
    return res.status(404).json({ success: false, message: 'Job posting not found.' });
  }

  Job.findByIdAndUpdate(job._id, { $inc: { viewsCount: 1 } }).exec();

  let isSaved = false;
  let existingApplication = null;
  if (req.user) {
    const [saved, app] = await Promise.all([
      SavedJob.findOne({ user: req.user._id, job: job._id }),
      Application.findOne({ applicant: req.user._id, job: job._id }),
    ]);
    isSaved = Boolean(saved);
    existingApplication = app;
  }

  res.json({
    success: true,
    job,
    isSaved,
    hasApplied: Boolean(existingApplication),
    application: existingApplication,
  });
});

// POST /api/jobs
const createJob = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  let company = await Company.findOne({ owner: req.user._id });
  if (!company && req.user.company) {
    company = await Company.findById(req.user.company);
  }
  if (!company) {
    company = await Company.create({
      name: req.body.companyName || `${req.user.name}'s Company`,
      owner: req.user._id,
      location: req.body.location || 'Remote',
    });
    await User.findByIdAndUpdate(req.user._id, { company: company._id });
  }

  const skills = Array.isArray(req.body.skills)
    ? req.body.skills.map((s) => s.trim()).filter(Boolean)
    : String(req.body.skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const requirements = Array.isArray(req.body.requirements)
    ? req.body.requirements.map((r) => r.trim()).filter(Boolean)
    : String(req.body.requirements || '')
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);

  const job = await Job.create({
    title: req.body.title,
    company: company._id,
    recruiter: req.user._id,
    category: req.body.category,
    location: req.body.location,
    jobType: req.body.jobType || 'Full-time',
    experienceMin: Number(req.body.experienceMin || 0),
    experienceMax: Number(req.body.experienceMax || 5),
    salaryMin: Number(req.body.salaryMin || 0),
    salaryMax: Number(req.body.salaryMax || 0),
    salaryCurrency: req.body.salaryCurrency || 'USD',
    description: req.body.description,
    requirements,
    skills,
    featured: Boolean(req.body.featured),
  });

  await job.populate('company', 'name location industry logoUrl');

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'JOB_CREATED',
    targetType: 'Job',
    targetId: job._id,
    details: `Posted job: ${job.title} at ${company.name}`,
  });

  res.status(201).json({ success: true, message: 'Job posted successfully.', job });
});

// PUT /api/jobs/:id
const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    return res.status(404).json({ success: false, message: 'Job not found.' });
  }

  if (req.user.role !== 'admin' && String(job.recruiter) !== String(req.user._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this job.' });
  }

  const fields = [
    'title',
    'category',
    'location',
    'jobType',
    'experienceMin',
    'experienceMax',
    'salaryMin',
    'salaryMax',
    'salaryCurrency',
    'description',
    'status',
    'featured',
  ];

  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field];
    }
  });

  if (req.body.skills !== undefined) {
    job.skills = Array.isArray(req.body.skills)
      ? req.body.skills.map((s) => s.trim()).filter(Boolean)
      : String(req.body.skills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }

  if (req.body.requirements !== undefined) {
    job.requirements = Array.isArray(req.body.requirements)
      ? req.body.requirements.map((r) => r.trim()).filter(Boolean)
      : String(req.body.requirements)
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean);
  }

  await job.save();
  await job.populate('company', 'name location industry logoUrl');

  res.json({ success: true, message: 'Job updated successfully.', job });
});

// DELETE /api/jobs/:id
const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) {
    return res.status(404).json({ success: false, message: 'Job not found.' });
  }

  if (req.user.role !== 'admin' && String(job.recruiter) !== String(req.user._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to delete this job.' });
  }

  await Application.deleteMany({ job: job._id });
  await SavedJob.deleteMany({ job: job._id });
  await job.deleteOne();

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'JOB_DELETED',
    targetType: 'Job',
    targetId: job._id,
    details: `Deleted job: ${job.title}`,
  });

  res.json({ success: true, message: 'Job deleted successfully.' });
});

// POST /api/jobs/:id/save
const toggleSaveJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job || job.status !== 'active') {
    return res.status(404).json({ success: false, message: 'Active job not found.' });
  }

  const existing = await SavedJob.findOne({ user: req.user._id, job: job._id });
  if (existing) {
    await existing.deleteOne();
    return res.json({ success: true, saved: false, message: 'Job removed from saved list.' });
  }

  await SavedJob.create({ user: req.user._id, job: job._id });
  res.status(201).json({ success: true, saved: true, message: 'Job saved to your bookmarks.' });
});

// GET /api/jobs/saved/mine
const getSavedJobs = asyncHandler(async (req, res) => {
  const saved = await SavedJob.find({ user: req.user._id })
    .populate({
      path: 'job',
      populate: { path: 'company', select: 'name location industry logoUrl isVerified' },
    })
    .sort({ createdAt: -1 });

  const jobs = saved.filter((item) => item.job && item.job.status === 'active').map((item) => item.job);
  res.json({ success: true, jobs });
});

module.exports = {
  getPublicStats,
  getJobs,
  getRecruiterJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  toggleSaveJob,
  getSavedJobs,
};
