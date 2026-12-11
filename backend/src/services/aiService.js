const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');

const getBaseUrl = () => {
  const raw = (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(raw)) {
    return `http://${raw}`;
  }
  return raw;
};

const formatJobForAI = (job) => ({
  jobId: String(job._id),
  title: job.title || '',
  company: job.company?.name || '',
  category: job.category || '',
  description: job.description || '',
  requirements: Array.isArray(job.requirements) ? job.requirements : [],
  skills: Array.isArray(job.skills) ? job.skills : [],
  experienceMin: job.experienceMin || 0,
  experienceMax: job.experienceMax || null,
  location: job.location || '',
  jobType: job.jobType || '',
});

const analyzeResumePdf = async (filePath, originalName, jobs = []) => {
  const formData = new FormData();
  formData.append('file', fs.createReadStream(filePath), {
    filename: originalName,
    contentType: 'application/pdf',
  });
  formData.append('jobs_json', JSON.stringify(jobs.map(formatJobForAI)));

  const response = await axios.post(`${getBaseUrl()}/api/ai/analyze-resume-pdf`, formData, {
    headers: formData.getHeaders(),
    timeout: 60000,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
  });
  return response.data;
};

const analyzeResumeText = async (resumeText, jobs = []) => {
  const response = await axios.post(
    `${getBaseUrl()}/api/ai/analyze-resume-text`,
    {
      resumeText,
      jobs: jobs.map(formatJobForAI),
    },
    { timeout: 60000 }
  );
  return response.data;
};

const matchJobsForResume = async ({ resumeText, extractedSkills, estimatedYearsExperience, jobs }) => {
  const response = await axios.post(
    `${getBaseUrl()}/api/ai/match-jobs`,
    {
      resumeText,
      extractedSkills,
      estimatedYearsExperience,
      jobs: jobs.map(formatJobForAI),
    },
    { timeout: 60000 }
  );
  return response.data;
};

const matchCandidateToJob = async ({ resumeText, extractedSkills, estimatedYearsExperience, job }) => {
  const response = await axios.post(
    `${getBaseUrl()}/api/ai/match-candidate`,
    {
      resumeText,
      extractedSkills,
      estimatedYearsExperience,
      job: formatJobForAI(job),
    },
    { timeout: 45000 }
  );
  return response.data;
};

const checkAiHealth = async () => {
  const response = await axios.get(`${getBaseUrl()}/health`, { timeout: 10000 });
  return response.data;
};

module.exports = {
  formatJobForAI,
  analyzeResumePdf,
  analyzeResumeText,
  matchJobsForResume,
  matchCandidateToJob,
  checkAiHealth,
};
