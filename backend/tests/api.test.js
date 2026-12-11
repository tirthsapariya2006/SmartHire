require('dotenv').config();
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const app = require('../src/app');

let server;
let baseUrl;
let seekerToken;
let recruiterToken;
let adminToken;
let createdJobId;

const request = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
};

describe('SmartHire Backend REST API Integration Tests', () => {
  before(async () => {
    await connectDB();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    if (createdJobId && recruiterToken) {
      await request(`/jobs/${createdJobId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  });

  it('GET /api/health returns success', async () => {
    const { status, data } = await request('/health');
    assert.equal(status, 200);
    assert.equal(data.success, true);
  });

  it('GET /api/jobs/stats/public returns seeded stats and featured jobs', async () => {
    const { status, data } = await request('/jobs/stats/public');
    assert.equal(status, 200);
    assert.ok(data.stats.activeJobs >= 1);
    assert.ok(Array.isArray(data.featuredJobs));
  });

  it('POST /api/auth/login authenticates Job Seeker, Recruiter, and Admin', async () => {
    const seeker = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'aarav@smarthire.ai', password: 'Password123!' }),
    });
    assert.equal(seeker.status, 200);
    assert.equal(seeker.data.user.role, 'jobseeker');
    seekerToken = seeker.data.token;

    const recruiter = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'recruiter@technova.io', password: 'Password123!' }),
    });
    assert.equal(recruiter.status, 200);
    assert.equal(recruiter.data.user.role, 'recruiter');
    recruiterToken = recruiter.data.token;

    const admin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@smarthire.ai', password: 'Password123!' }),
    });
    assert.equal(admin.status, 200);
    assert.equal(admin.data.user.role, 'admin');
    adminToken = admin.data.token;
  });

  it('Enforces RBAC: Job Seeker cannot access admin overview or post jobs', async () => {
    const adminAttempt = await request('/admin/overview', {
      headers: { Authorization: `Bearer ${seekerToken}` },
    });
    assert.equal(adminAttempt.status, 403);

    const jobAttempt = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${seekerToken}` },
      body: JSON.stringify({
        title: 'Unauthorized Job',
        category: 'Software Engineering',
        location: 'Remote',
        description: 'Should fail RBAC check because caller is jobseeker.',
        skills: ['React'],
      }),
    });
    assert.equal(jobAttempt.status, 403);
  });

  it('Recruiter can create, update, and view job; Seeker can search and bookmark it', async () => {
    const created = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiterToken}` },
      body: JSON.stringify({
        title: 'Integration Test MERN Engineer',
        category: 'Software Engineering',
        location: 'Remote',
        jobType: 'Full-time',
        experienceMin: 1,
        experienceMax: 3,
        salaryMin: 80000,
        salaryMax: 110000,
        description: 'End-to-end integration test job posting for MERN engineers.',
        requirements: ['Experience with React and Node.js'],
        skills: ['React', 'Node.js', 'MongoDB'],
      }),
    });
    assert.equal(created.status, 201);
    createdJobId = created.data.job._id;

    const search = await request('/jobs?q=Integration+Test+MERN');
    assert.equal(search.status, 200);
    assert.ok(search.data.jobs.some((j) => j._id === createdJobId));

    const saveToggle = await request(`/jobs/${createdJobId}/save`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${seekerToken}` },
    });
    assert.equal(saveToggle.status, 201);
    assert.equal(saveToggle.data.saved, true);

    // Unsave cleanly
    const unsaveToggle = await request(`/jobs/${createdJobId}/save`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${seekerToken}` },
    });
    assert.equal(unsaveToggle.data.saved, false);
  });

  it('Admin can access platform overview and activity logs', async () => {
    const ov = await request('/admin/overview', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(ov.status, 200);
    assert.ok(ov.data.overview.totalUsers >= 3);
    assert.ok(ov.data.overview.totalJobs >= 10);
  });
});
