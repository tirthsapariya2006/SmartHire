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
    statusUpdatedAt: { type: Date, default: Date.now },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedAt: { type: Date, default: Date.now },
        note: { type: String, default: '' },
      },
    ],
    schemaVersion: { type: Number, default: 2 },
  },
  { timestamps: true }
);

applicationSchema.pre('save', function trackStatusHistory(next) {
  if (this.isNew && (!this.statusHistory || this.statusHistory.length === 0)) {
    this.statusHistory = [{ status: this.status, changedAt: new Date() }];
    this.statusUpdatedAt = new Date();
  } else if (this.isModified('status')) {
    this.statusUpdatedAt = new Date();
    this.statusHistory.push({ status: this.status, changedAt: new Date() });
  }
  next();
});

applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
applicationSchema.index({ recruiter: 1, status: 1, aiMatchScore: -1 });

module.exports = mongoose.model('Application', applicationSchema);
