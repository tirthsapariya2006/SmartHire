const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const Company = require('../models/Company');
const { asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  phone: user.phone,
  location: user.location,
  headline: user.headline,
  bio: user.bio,
  skills: user.skills,
  experienceYears: user.experienceYears,
  education: user.education,
  portfolioUrl: user.portfolioUrl,
  linkedinUrl: user.linkedinUrl,
  githubUrl: user.githubUrl,
  company: user.company,
  createdAt: user.createdAt,
});

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
  }

  const { name, email, password, role, companyName, industry, location } = req.body;

  // Prevent public admin registration
  const assignedRole = role === 'recruiter' ? 'recruiter' : 'jobseeker';

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
  }

  const user = await User.create({
    name,
    email,
    password,
    role: assignedRole,
    location: location || '',
  });

  if (assignedRole === 'recruiter') {
    const company = await Company.create({
      name: companyName?.trim() || `${name}'s Company`,
      owner: user._id,
      industry: industry || 'Technology',
      location: location || 'Remote',
    });
    user.company = company._id;
    await user.save();
    await user.populate('company');
  }

  await logActivity({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    targetType: 'User',
    targetId: user._id,
    details: `${user.name} registered as ${user.role}`,
  });

  const token = generateToken(user._id);
  res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password').populate('company');

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  if (!user.isActive) {
    return res.status(403).json({ success: false, message: 'Account is suspended. Please contact an administrator.' });
  }

  await User.findByIdAndUpdate(user._id, { lastLoginAt: new Date() }).exec();

  await logActivity({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_LOGIN',
    targetType: 'User',
    targetId: user._id,
    details: `${user.email} signed in`,
  });

  const token = generateToken(user._id);
  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: 'USER_LOGOUT',
      targetType: 'User',
      targetId: req.user._id,
      details: `${req.user.email} signed out`,
    });
  }
  res.json({ success: true, message: 'Logged out successfully.' });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('company');
  res.json({
    success: true,
    user: sanitizeUser(user),
  });
});

// PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'phone',
    'location',
    'headline',
    'bio',
    'skills',
    'experienceYears',
    'education',
    'portfolioUrl',
    'linkedinUrl',
    'githubUrl',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (typeof updates.skills === 'string') {
    updates.skills = updates.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  }).populate('company');

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(user),
  });
});

module.exports = { register, login, logout, getMe, updateProfile };
