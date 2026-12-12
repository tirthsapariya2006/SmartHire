const fs = require('fs');
const path = require('path');
const Resume = require('../models/Resume');
const Job = require('../models/Job');
const User = require('../models/User');
const Application = require('../models/Application');
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyPdfMagicBytes } = require('../middleware/upload');
const { analyzeResumePdf, matchJobsForResume } = require('../services/aiService');
const { createNotification } = require('../utils/notificationHelper');
const { logActivity } = require('../utils/activityLogger');

// POST /api/resumes/upload
const uploadAndAnalyzeResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please upload a PDF resume file.' });
  }

  const filePath = req.file.path;

  if (!verifyPdfMagicBytes(filePath)) {
    fs.unlink(filePath, () => {});
    return res.status(400).json({ success: false, message: 'Invalid PDF file signature.' });
  }

  const activeJobs = await Job.find({ status: 'active' })
    .populate('company', 'name')
    .sort({ createdAt: -1 })
    .limit(50);

  let analysis;
  try {
    analysis = await analyzeResumePdf(filePath, req.file.originalname, activeJobs);
  } catch (err) {
    fs.unlink(filePath, () => {});
    const detail = err.response?.data?.detail || err.message;
    return res.status(502).json({
      success: false,
      message: `AI Resume Analysis failed: ${detail}. Ensure the Python AI service is running.`,
    });
  }

  await Resume.updateMany({ user: req.user._id, isPrimary: true }, { isPrimary: false });

  const fileData = fs.existsSync(filePath) ? fs.readFileSync(filePath) : undefined;

  const resume = await Resume.create({
    user: req.user._id,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    filePath: req.file.path,
    fileSize: req.file.size,
    mimeType: req.file.mimetype || 'application/pdf',
    fileData,
    extractedText: analysis.extractedText,
    skills: analysis.skills || [],
    categorizedSkills: analysis.categorizedSkills || {},
    education: analysis.education || [],
    experience: analysis.experience || [],
    certifications: analysis.certifications || [],
    estimatedYearsExperience: analysis.estimatedYearsExperience || 0,
    contactInfo: analysis.contactInfo || {},
    resumeQuality: analysis.resumeQuality || {},
    recommendedJobs: analysis.recommendedJobs || [],
    methodologyNote: analysis.methodologyNote || '',
    parserEngine: analysis.parserEngine || 'PyMuPDF',
    isPrimary: true,
  });

  // Sync user's profile skills & experience if requested or not yet populated
  const user = await User.findById(req.user._id);
  if (user) {
    const mergedSkills = Array.from(new Set([...(user.skills || []), ...(analysis.skills || [])]));
    user.skills = mergedSkills.slice(0, 40);
    if (!user.experienceYears && analysis.estimatedYearsExperience > 0) {
      user.experienceYears = analysis.estimatedYearsExperience;
    }
    if ((!user.education || user.education.length === 0) && analysis.education?.length) {
      user.education = analysis.education.map((e) => ({
        degree: e.degree,
        institution: e.institution,
        year: e.year,
      }));
    }
    await user.save();
  }

  await createNotification({
    user: req.user._id,
    title: 'Resume Analysis Complete',
    message: `Extracted ${analysis.skills?.length || 0} skills and matched ${analysis.recommendedJobs?.length || 0} active jobs.`,
    type: 'resume_analysis',
    relatedId: resume._id,
  });

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'RESUME_ANALYZED',
    targetType: 'Resume',
    targetId: resume._id,
    details: `Analyzed ${req.file.originalname} (${analysis.skills?.length || 0} skills found)`,
  });

  const resumeObj = resume.toObject();
  delete resumeObj.fileData;

  res.status(201).json({
    success: true,
    message: 'Resume uploaded and analyzed successfully.',
    resume: resumeObj,
  });
});

// POST /api/resumes/:id/reanalyze
const reanalyzeResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found.' });
  }

  const activeJobs = await Job.find({ status: 'active' })
    .populate('company', 'name')
    .sort({ createdAt: -1 })
    .limit(50);

  const recommended = await matchJobsForResume({
    resumeText: resume.extractedText,
    extractedSkills: resume.skills,
    estimatedYearsExperience: resume.estimatedYearsExperience,
    jobs: activeJobs,
  });

  resume.recommendedJobs = recommended.slice(0, 10);
  await resume.save();

  res.json({
    success: true,
    message: 'Job recommendations refreshed against current open positions.',
    resume,
  });
});

// GET /api/resumes/mine
const getMyResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id })
    .select('-extractedText')
    .sort({ isPrimary: -1, createdAt: -1 });
  res.json({ success: true, resumes });
});

// GET /api/resumes/latest
const getLatestResumeReport = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ user: req.user._id }).sort({ isPrimary: -1, createdAt: -1 });
  if (!resume) {
    return res.json({ success: true, resume: null });
  }

  // Refresh recommendations against live active jobs if AI service is available
  if (req.query.refresh === 'true' && resume.extractedText) {
    try {
      const activeJobs = await Job.find({ status: 'active' })
        .populate('company', 'name')
        .sort({ createdAt: -1 })
        .limit(50);
      const recommended = await matchJobsForResume({
        resumeText: resume.extractedText,
        extractedSkills: resume.skills,
        estimatedYearsExperience: resume.estimatedYearsExperience,
        jobs: activeJobs,
      });
      resume.recommendedJobs = recommended.slice(0, 10);
      await resume.save();
    } catch {
      // Keep cached recommendations if AI service is unreachable
    }
  }

  res.json({ success: true, resume });
});

// DELETE /api/resumes/:id
const deleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found.' });
  }

  if (resume.filePath && fs.existsSync(resume.filePath)) {
    fs.unlink(resume.filePath, () => {});
  }

  await resume.deleteOne();
  res.json({ success: true, message: 'Resume deleted successfully.' });
});

// GET /api/resumes/:id/download
const downloadResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findById(req.params.id).select('+fileData');
  if (!resume) {
    return res.status(404).json({ success: false, message: 'Resume not found.' });
  }

  const isOwner = String(resume.user) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  let isRecruiterForApplicant = false;

  if (req.user.role === 'recruiter') {
    const appExists = await Application.exists({
      recruiter: req.user._id,
      applicant: resume.user,
    });
    isRecruiterForApplicant = Boolean(appExists);
  }

  if (!isOwner && !isAdmin && !isRecruiterForApplicant) {
    return res.status(403).json({ success: false, message: 'Not authorized to access this resume file.' });
  }

  res.setHeader('Content-Type', resume.mimeType || 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${resume.originalName}"`);

  const resolvedPath = path.resolve(resume.filePath);
  if (fs.existsSync(resolvedPath)) {
    return fs.createReadStream(resolvedPath).pipe(res);
  }

  if (resume.fileData && resume.fileData.length > 0) {
    return res.send(resume.fileData);
  }

  return res.status(404).json({ success: false, message: 'Resume PDF file is missing on server.' });
});

module.exports = {
  uploadAndAnalyzeResume,
  reanalyzeResume,
  getMyResumes,
  getLatestResumeReport,
  deleteResume,
  downloadResume,
};
