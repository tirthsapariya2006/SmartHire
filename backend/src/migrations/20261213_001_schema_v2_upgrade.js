const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Resume = require('../models/Resume');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

module.exports = {
  name: '20261213_001_schema_v2_upgrade',
  version: 2,
  description:
    'Backfill v2 schema fields (User.lastLoginAt, Job.slug, Resume.mimeType, Application.statusHistory/statusUpdatedAt, schemaVersion=2) and synchronize all Mongoose indexes.',

  async up() {
    // 1. Users: backfill schemaVersion & lastLoginAt
    const userRes = await User.updateMany(
      { $or: [{ schemaVersion: { $exists: false } }, { schemaVersion: { $lt: 2 } }] },
      { $set: { schemaVersion: 2 } }
    );
    await User.updateMany({ lastLoginAt: { $exists: false } }, { $set: { lastLoginAt: null } });

    // 2. Jobs: backfill slug & schemaVersion
    const jobsToUpdate = await Job.find({
      $or: [{ slug: { $exists: false } }, { slug: '' }, { schemaVersion: { $lt: 2 } }, { schemaVersion: { $exists: false } }],
    });
    let jobsUpdated = 0;
    for (const job of jobsToUpdate) {
      if (!job.slug && job.title) {
        const base = job.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 60);
        job.slug = `${base}-${String(job._id).slice(-6)}`;
      }
      job.schemaVersion = 2;
      await job.save({ validateBeforeSave: false });
      jobsUpdated += 1;
    }

    // 3. Resumes: backfill mimeType & schemaVersion
    const resumeRes = await Resume.updateMany(
      { $or: [{ schemaVersion: { $exists: false } }, { schemaVersion: { $lt: 2 } }, { mimeType: { $exists: false } }] },
      { $set: { mimeType: 'application/pdf', schemaVersion: 2 } }
    );

    // 4. Applications: backfill statusUpdatedAt, statusHistory & schemaVersion
    const appsToUpdate = await Application.find({
      $or: [
        { schemaVersion: { $exists: false } },
        { schemaVersion: { $lt: 2 } },
        { statusHistory: { $exists: false } },
        { statusHistory: { $size: 0 } },
      ],
    });
    let appsUpdated = 0;
    for (const app of appsToUpdate) {
      if (!app.statusUpdatedAt) {
        app.statusUpdatedAt = app.updatedAt || app.createdAt || new Date();
      }
      if (!Array.isArray(app.statusHistory) || app.statusHistory.length === 0) {
        app.statusHistory = [
          {
            status: app.status || 'pending',
            changedAt: app.updatedAt || app.createdAt || new Date(),
            note: 'Backfilled during schema v2 migration',
          },
        ];
      }
      app.schemaVersion = 2;
      await app.save({ validateBeforeSave: false });
      appsUpdated += 1;
    }

    // 5. Synchronize Mongoose indexes across all collections
    const models = [User, Company, Job, Resume, Application, SavedJob, Notification, ActivityLog];
    for (const Model of models) {
      await Model.syncIndexes();
    }

    return {
      usersUpdated: userRes.modifiedCount,
      jobsUpdated,
      resumesUpdated: resumeRes.modifiedCount,
      applicationsUpdated: appsUpdated,
      indexesSynced: models.map((m) => m.modelName),
    };
  },
};
