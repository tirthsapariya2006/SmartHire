const Company = require('../models/Company');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');

// GET /api/companies/mine
const getMyCompany = asyncHandler(async (req, res) => {
  let company = await Company.findOne({ owner: req.user._id });
  if (!company && req.user.company) {
    company = await Company.findById(req.user.company);
  }
  res.json({ success: true, company });
});

// PUT /api/companies/mine
const upsertMyCompany = asyncHandler(async (req, res) => {
  const { name, industry, website, location, size, description, logoUrl } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Company name is required.' });
  }

  let company = await Company.findOne({ owner: req.user._id });
  if (company) {
    company.name = name.trim();
    if (industry !== undefined) company.industry = industry;
    if (website !== undefined) company.website = website;
    if (location !== undefined) company.location = location;
    if (size !== undefined) company.size = size;
    if (description !== undefined) company.description = description;
    if (logoUrl !== undefined) company.logoUrl = logoUrl;
    await company.save();
  } else {
    company = await Company.create({
      name: name.trim(),
      owner: req.user._id,
      industry: industry || 'Technology',
      website: website || '',
      location: location || '',
      size: size || '11-50',
      description: description || '',
      logoUrl: logoUrl || '',
    });
    await User.findByIdAndUpdate(req.user._id, { company: company._id });
  }

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'COMPANY_UPDATED',
    targetType: 'Company',
    targetId: company._id,
    details: `Updated company profile: ${company.name}`,
  });

  res.json({ success: true, message: 'Company profile saved.', company });
});

module.exports = { getMyCompany, upsertMyCompany };
