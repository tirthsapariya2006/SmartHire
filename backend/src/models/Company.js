const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 120,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    industry: { type: String, trim: true, default: 'Technology' },
    website: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    size: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '500+', ''],
      default: '11-50',
    },
    description: { type: String, trim: true, maxlength: 3000, default: '' },
    logoUrl: { type: String, trim: true, default: '' },
    isVerified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

companySchema.index({ name: 'text', industry: 'text', location: 'text' });

module.exports = mongoose.model('Company', companySchema);
