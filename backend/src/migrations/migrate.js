require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Migration = require('../models/Migration');

const migrationsDir = __dirname;

const loadMigrationFiles = () =>
  fs
    .readdirSync(migrationsDir)
    .filter((file) => /^\d+.*\.js$/.test(file))
    .sort()
    .map((file) => {
      const mod = require(path.join(migrationsDir, file));
      return { file, ...mod };
    });

const run = async () => {
  const command = process.argv[2] || 'up';
  await connectDB();

  const files = loadMigrationFiles();
  const appliedDocs = await Migration.find().sort({ name: 1 });
  const appliedSet = new Set(appliedDocs.map((m) => m.name));

  if (command === 'status') {
    console.log('\nSmartHire Schema Migration Status:');
    for (const m of files) {
      const state = appliedSet.has(m.name) ? 'APPLIED' : 'PENDING';
      console.log(`  [${state}] ${m.name} (v${m.version || 1}) - ${m.description || ''}`);
    }
    await mongoose.disconnect();
    return;
  }

  if (command === 'up') {
    let executed = 0;
    for (const m of files) {
      if (appliedSet.has(m.name)) {
        console.log(`Skipping already applied migration: ${m.name}`);
        continue;
      }
      console.log(`Applying migration: ${m.name}...`);
      const summaryObj = await m.up();
      const summary = JSON.stringify(summaryObj || {});
      await Migration.create({
        name: m.name,
        version: m.version || 1,
        summary,
      });
      console.log(`Completed ${m.name}: ${summary}`);
      executed += 1;
    }
    if (executed === 0) {
      console.log('Database schema is already up to date.');
    }
    await mongoose.disconnect();
    return;
  }

  console.error(`Unknown migration command "${command}". Use "up" or "status".`);
  await mongoose.disconnect();
  process.exit(1);
};

run().catch(async (err) => {
  console.error('Migration failed:', err);
  try {
    await mongoose.disconnect();
  } catch {
    // Ignore disconnect errors
  }
  process.exit(1);
});
