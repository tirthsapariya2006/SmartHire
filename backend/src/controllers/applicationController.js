const Application = require('../models/Application');
const Job = require('../models/Job');
const Resume = require('../models/Resume');
const { asyncHandler } = require('../middleware/errorHandler');
const { matchCandidateToJob } = require('../services/aiService');
const { createNotification } = require('../utils/notificationHelper');
const { logActivity } = require('../utils/activityLogger');

// Compute fallback match if AI service is temporarily unreachable or candidate has profile skills only
const computeLocalFallbackMatch = (candidateSkills = [], jobSkills = [], expYears = 0, reqMin = 0) => {
  const normCandidate = new Set(candidateSkills.map((s) => s.toLowerCase()));
  const matchedSkills = jobSkills.filter((s) => normCandidate.has(s.toLowerCase()));
  const missingSkills = jobSkills.filter((s) => !normCandidate.has(s.toLowerCase()));
  const skillScore = jobSkills.length ? Math.round((matchedSkills.length / jobSkills.length) * 100) : 50;
  const expScore = reqMin > 0 ? Math.min(100, Math.round((expYears / reqMin) * 100)) : 100;
  const score = Math.round(0.8 * skillScore + 0.2 * expScore);
  const recommendation =
    score >= 80 ? 'Strong Match' : score >= 60 ? 'Good Match' : score >= 40 ? 'Fair Match' : 'Low Match';

  return {
    matchScore: score,
    skillScore,
    tfidfScore: 0,
    experienceScore: expScore,
    matchedSkills,
    missingSkills,
    recommendation,
    explanation: `Fallback skill comparison (${matchedSkills.length}/${jobSkills.length} required skills matched).`,
  };
};

// POST /api/applications
const applyForJob = asyncHandler(async (req, res) => {
  const { jobId, resumeId, coverLetter } = req.body;

  if (!jobId) {
    return res.status(400).json({ success: false, message: 'jobId is required.' });
  }

  const job = await Job.findById(jobId).populate('company', 'name');
  if (!job || job.status !== 'active') {
    return res.status(404).json({ success: false, message: 'Active job posting not found.' });
  }

  const existing = await Application.findOne({ job: job._id, applicant: req.user._id });
  if (existing) {
    return res.status(409).json({ success: false, message: 'You have already applied to this job.' });
  }

  let resume = null;
  if (resumeId) {
    resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
  }
  if (!resume) {
    resume = await Resume.findOne({ user: req.user._id }).sort({ isPrimary: -1, createdAt: -1 });
  }

  let aiMatchScore = 0;
  let aiMatchDetails = {
    skillScore: 0,
    tfidfScore: 0,
    experienceScore: 0,
    matchedSkills: [],
    missingSkills: job.skills || [],
    recommendation: 'No Resume Uploaded',
    explanation: 'Upload a PDF resume to generate an AI match analysis.',
  };

  if (resume && resume.extractedText) {
    try {
      const aiResult = await matchCandidateToJob({
        resumeText: resume.extractedText,
        extractedSkills: resume.skills || [],
        estimatedYearsExperience: resume.estimatedYearsExperience || req.user.experienceYears || 0,
        job,
      });
      aiMatchScore = aiResult.matchScore;
      aiMatchDetails = {
        skillScore: aiResult.skillScore,
        tfidfScore: aiResult.tfidfScore,
        experienceScore: aiResult.experienceScore,
        matchedSkills: aiResult.matchedSkills,
        missingSkills: aiResult.missingSkills,
        recommendation: aiResult.recommendation,
        explanation: aiResult.explanation,
      };
    } catch (err) {
      console.warn('AI service unavailable during apply, using fallback skill match:', err.message);
      const fallback = computeLocalFallbackMatch(
        resume.skills || req.user.skills || [],
        job.skills || [],
        resume.estimatedYearsExperience || req.user.experienceYears || 0,
        job.experienceMin || 0
      );
      aiMatchScore = fallback.matchScore;
      aiMatchDetails = fallback;
    }
  } else if (req.user.skills?.length) {
    const fallback = computeLocalFallbackMatch(
      req.user.skills,
      job.skills || [],
      req.user.experienceYears || 0,
      job.experienceMin || 0
    );
    aiMatchScore = fallback.matchScore;
    aiMatchDetails = fallback;
  }

  const application = await Application.create({
    job: job._id,
    applicant: req.user._id,
    recruiter: job.recruiter,
    resume: resume ? resume._id : null,
    coverLetter: coverLetter || '',
    aiMatchScore,
    aiMatchDetails,
  });

  await Job.findByIdAndUpdate(job._id, { $inc: { applicantsCount: 1 } });

  await createNotification({
    user: job.recruiter,
    title: `New Applicant for ${job.title}`,
    message: `${req.user.name} applied (${aiMatchScore}% AI match estimate).`,
    type: 'application',
    relatedId: application._id,
  });

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'JOB_APPLIED',
    targetType: 'Application',
    targetId: application._id,
    details: `${req.user.name} applied to ${job.title} (Match: ${aiMatchScore}%)`,
  });

  await application.populate([
    { path: 'job', populate: { path: 'company', select: 'name location' } },
    { path: 'resume', select: 'originalName skills estimatedYearsExperience' },
  ]);

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    application,
  });
});

// GET /api/applications/mine
const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicant: req.user._id })
    .populate({
      path: 'job',
      populate: { path: 'company', select: 'name location industry logoUrl' },
    })
    .populate('resume', 'originalName skills')
    .sort({ createdAt: -1 });

  res.json({ success: true, applications });
});

// GET /api/applications/recruiter
const getRecruiterApplications = asyncHandler(async (req, res) => {
  const { jobId, status, sort = 'match_desc' } = req.query;
  const filter = { recruiter: req.user._id };
  if (jobId && jobId !== 'all') filter.job = jobId;
  if (status && status !== 'all') filter.status = status;

  let sortOpt = { aiMatchScore: -1, createdAt: -1 };
  if (sort === 'newest') sortOpt = { createdAt: -1 };
  if (sort === 'oldest') sortOpt = { createdAt: 1 };

  const [applications, allRecruiterApps] = await Promise.all([
    Application.find(filter)
      .populate('applicant', 'name email phone location headline skills experienceYears linkedinUrl githubUrl')
      .populate('job', 'title location jobType category skills experienceMin')
      .populate('resume', 'originalName fileName skills education experience certifications estimatedYearsExperience resumeQuality')
      .sort(sortOpt),
    Application.find({ recruiter: req.user._id }).select('status aiMatchScore job'),
  ]);

  const statusCounts = {
    pending: 0,
    reviewed: 0,
    shortlisted: 0,
    interview: 0,
    rejected: 0,
    hired: 0,
  };
  let totalScore = 0;
  allRecruiterApps.forEach((app) => {
    if (statusCounts[app.status] !== undefined) statusCounts[app.status] += 1;
    totalScore += app.aiMatchScore || 0;
  });

  const avgMatchScore = allRecruiterApps.length
    ? Math.round(totalScore / allRecruiterApps.length)
    : 0;

  res.json({
    success: true,
    applications,
    analytics: {
      totalApplications: allRecruiterApps.length,
      avgMatchScore,
      statusCounts,
    },
  });
});

// PUT /api/applications/:id/status
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, recruiterNotes } = req.body;
  const validStatuses = ['pending', 'reviewed', 'shortlisted', 'interview', 'rejected', 'hired'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid application status.' });
  }

  const application = await Application.findById(req.params.id).populate('job', 'title');
  if (!application) {
    return res.status(404).json({ success: false, message: 'Application not found.' });
  }

  if (req.user.role !== 'admin' && String(application.recruiter) !== String(req.user._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this application.' });
  }

  application.status = status;
  if (recruiterNotes !== undefined) application.recruiterNotes = recruiterNotes;
  await application.save();

  await createNotification({
    user: application.applicant,
    title: `Application ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    message: `Your application for ${application.job?.title || 'a job'} was updated to "${status}".`,
    type: 'status_update',
    relatedId: application._id,
  });

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'APPLICATION_STATUS_UPDATED',
    targetType: 'Application',
    targetId: application._id,
    details: `Application for ${application.job?.title} marked as ${status}`,
  });

  res.json({
    success: true,
    message: `Candidate status updated to ${status}.`,
    application,
  });
});

module.exports = {
  applyForJob,
  getMyApplications,
  getRecruiterApplications,
  updateApplicationStatus,
};
