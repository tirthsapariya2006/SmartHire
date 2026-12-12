const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: 150,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Job category is required'],
      trim: true,
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      index: true,
    },
    jobType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Remote', 'Contract', 'Internship'],
      default: 'Full-time',
      index: true,
    },
    experienceMin: { type: Number, min: 0, max: 30, default: 0 },
    experienceMax: { type: Number, min: 0, max: 40, default: 5 },
    salaryMin: { type: Number, min: 0, default: 0 },
    salaryMax: { type: Number, min: 0, default: 0 },
    salaryCurrency: { type: String, default: 'USD' },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
    },
    requirements: [{ type: String, trim: true }],
    skills: {
      type: [{ type: String, trim: true }],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one required skill is needed',
      },
    },
    status: {
      type: String,
      enum: ['active', 'closed', 'removed'],
      default: 'active',
      index: true,
    },
    featured: { type: Boolean, default: false },
    applicantsCount: { type: Number, default: 0 },
    viewsCount: { type: Number, default: 0 },
    slug: { type: String, trim: true, index: true },
    schemaVersion: { type: Number, default: 2 },
  },
  { timestamps: true }
);

jobSchema.pre('validate', function generateSlug(next) {
  if (!this.slug && this.title) {
    const base = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    const suffix = String(this._id).slice(-6);
    this.slug = `${base}-${suffix}`;
  }
  next();
});

jobSchema.index({
  title: 'text',
  description: 'text',
  category: 'text',
  location: 'text',
  skills: 'text',
});
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ status: 1, category: 1, jobType: 1, createdAt: -1 });
jobSchema.index({ status: 1, featured: -1, createdAt: -1 });

module.exports = mongoose.model('Job', jobSchema);
