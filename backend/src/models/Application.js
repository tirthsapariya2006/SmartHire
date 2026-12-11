const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
    coverLetter: { type: String, trim: true, maxlength: 3000, default: '' },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'shortlisted', 'interview', 'rejected', 'hired'],
      default: 'pending',
      index: true,
    },
    aiMatchScore: { type: Number, min: 0, max: 100, default: 0 },
    aiMatchDetails: {
      skillScore: { type: Number, default: 0 },
      tfidfScore: { type: Number, default: 0 },
      experienceScore: { type: Number, default: 0 },
      matchedSkills: [{ type: String }],
      missingSkills: [{ type: String }],
      recommendation: { type: String, default: 'Pending Analysis' },
      explanation: { type: String, default: '' },
    },
    recruiterNotes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
applicationSchema.index({ recruiter: 1, status: 1, aiMatchScore: -1 });

module.exports = mongoose.model('Application', applicationSchema);
