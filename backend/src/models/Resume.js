const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    filePath: { type: String, required: true },
    fileSize: { type: Number, required: true },
    mimeType: { type: String, default: 'application/pdf' },
    fileData: { type: Buffer, select: false },
    extractedText: { type: String, default: '' },
    skills: [{ type: String }],
    categorizedSkills: { type: mongoose.Schema.Types.Mixed, default: {} },
    education: [
      {
        degree: String,
        institution: String,
        year: String,
        raw: String,
      },
    ],
    experience: [
      {
        title: String,
        company: String,
        duration: String,
        highlights: [String],
      },
    ],
    certifications: [{ type: String }],
    estimatedYearsExperience: { type: Number, default: 0 },
    contactInfo: { type: mongoose.Schema.Types.Mixed, default: {} },
    resumeQuality: {
      score: { type: Number, default: 0 },
      wordCount: { type: Number, default: 0 },
      sectionsDetected: [{ type: String }],
      suggestions: [{ type: String }],
    },
    recommendedJobs: [
      {
        jobId: String,
        title: String,
        company: String,
        matchScore: Number,
        skillScore: Number,
        tfidfScore: Number,
        experienceScore: Number,
        matchedSkills: [String],
        missingSkills: [String],
        recommendation: String,
        explanation: String,
      },
    ],
    methodologyNote: { type: String, default: '' },
    parserEngine: { type: String, default: '' },
    isPrimary: { type: Boolean, default: true },
    schemaVersion: { type: Number, default: 2 },
  },
  { timestamps: true }
);

resumeSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
