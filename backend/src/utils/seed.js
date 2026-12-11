require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing SmartHire collections...');
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Job.deleteMany({}),
    Application.deleteMany({}),
    SavedJob.deleteMany({}),
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);

  // 1. Create Admin, Recruiters, and Job Seekers
  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@smarthire.ai',
    password: 'Password123!',
    role: 'admin',
    location: 'San Francisco, CA',
    headline: 'SmartHire Platform Administrator',
  });

  const recruiter1 = await User.create({
    name: 'Ananya Sharma',
    email: 'recruiter@technova.io',
    password: 'Password123!',
    role: 'recruiter',
    location: 'Bengaluru, India',
    headline: 'Head of Talent Acquisition at TechNova Cloud',
  });

  const recruiter2 = await User.create({
    name: 'Marcus Vance',
    email: 'talent@finpulse.com',
    password: 'Password123!',
    role: 'recruiter',
    location: 'New York, NY',
    headline: 'Engineering Recruiter at FinPulse',
  });

  const seeker1 = await User.create({
    name: 'Aarav Patel',
    email: 'aarav@smarthire.ai',
    password: 'Password123!',
    role: 'jobseeker',
    phone: '+91 98765 43210',
    location: 'Ahmedabad, India',
    headline: 'Full Stack MERN Developer & Cloud Enthusiast',
    bio: 'Final-year Computer Engineering student experienced in building production React, Node.js, Express, and MongoDB web platforms.',
    skills: ['React', 'JavaScript', 'Node.js', 'Express.js', 'MongoDB', 'Tailwind CSS', 'REST API', 'Git'],
    experienceYears: 1.5,
    education: [
      {
        degree: 'B.Tech in Computer Engineering',
        institution: 'Gujarat Technological University',
        year: '2022 - 2026',
      },
    ],
    githubUrl: 'https://github.com/aaravpatel',
    linkedinUrl: 'https://linkedin.com/in/aaravpatel',
  });

  const seeker2 = await User.create({
    name: 'Priya Nair',
    email: 'priya@smarthire.ai',
    password: 'Password123!',
    role: 'jobseeker',
    location: 'Hyderabad, India',
    headline: 'ML Engineer | Python, NLP & FastAPI',
    skills: ['Python', 'Machine Learning', 'NLP', 'spaCy', 'Scikit-learn', 'FastAPI', 'Docker', 'PostgreSQL'],
    experienceYears: 3,
  });

  // 2. Create Companies
  const company1 = await Company.create({
    name: 'TechNova Cloud',
    owner: recruiter1._id,
    industry: 'Cloud & SaaS',
    website: 'https://technova.example.com',
    location: 'Bengaluru, India',
    size: '201-500',
    description: 'Building next-generation developer productivity platforms and cloud-native enterprise tools.',
    isVerified: true,
  });

  const company2 = await Company.create({
    name: 'FinPulse Analytics',
    owner: recruiter2._id,
    industry: 'FinTech & AI',
    website: 'https://finpulse.example.com',
    location: 'New York, NY',
    size: '51-200',
    description: 'AI-driven risk modeling, real-time payments infrastructure, and intelligent financial copilots.',
    isVerified: true,
  });

  recruiter1.company = company1._id;
  await recruiter1.save();
  recruiter2.company = company2._id;
  await recruiter2.save();

  // 3. Create 10 diverse realistic Jobs
  const jobsData = [
    {
      title: 'Full Stack Developer (MERN)',
      company: company1._id,
      recruiter: recruiter1._id,
      category: 'Software Engineering',
      location: 'Bengaluru, India (Hybrid)',
      jobType: 'Full-time',
      experienceMin: 1,
      experienceMax: 4,
      salaryMin: 75000,
      salaryMax: 110000,
      description:
        'Join TechNova Cloud to architect and scale high-performance SaaS applications using React, Node.js, Express.js, and MongoDB. You will collaborate with product designers and DevOps teams to ship containerized cloud microservices.',
      requirements: [
        'Proficiency in React, JavaScript (ES6+), Node.js, Express.js, and MongoDB',
        'Experience building secure REST APIs with JWT authentication',
        'Familiarity with Docker, AWS, and CI/CD pipelines',
      ],
      skills: ['React', 'JavaScript', 'Node.js', 'Express.js', 'MongoDB', 'Docker', 'AWS'],
      featured: true,
    },
    {
      title: 'AI & NLP Engineer (Python / FastAPI)',
      company: company2._id,
      recruiter: recruiter2._id,
      category: 'AI & Data Science',
      location: 'Remote',
      jobType: 'Remote',
      experienceMin: 2,
      experienceMax: 5,
      salaryMin: 115000,
      salaryMax: 155000,
      description:
        'Design and deploy production NLP pipelines for document parsing, entity extraction, and semantic ranking using Python, spaCy, Scikit-learn, and FastAPI.',
      requirements: [
        'Hands-on production experience with Python, FastAPI, spaCy, and Scikit-learn',
        'Strong grasp of TF-IDF, embeddings, and evaluation metrics',
        'Experience deploying containerized ML services on Docker and Kubernetes',
      ],
      skills: ['Python', 'FastAPI', 'NLP', 'spaCy', 'Scikit-learn', 'Machine Learning', 'Docker'],
      featured: true,
    },
    {
      title: 'Frontend Engineer (React & Tailwind)',
      company: company1._id,
      recruiter: recruiter1._id,
      category: 'Frontend Development',
      location: 'Pune, India',
      jobType: 'Full-time',
      experienceMin: 0,
      experienceMax: 3,
      salaryMin: 60000,
      salaryMax: 90000,
      description:
        'Craft responsive, accessible SaaS dashboards using React, TypeScript/JavaScript, Tailwind CSS, and modern data visualization libraries.',
      requirements: [
        'Strong command of React, JavaScript, HTML5, CSS3, and Tailwind CSS',
        'Experience integrating REST APIs with Axios and managing client state',
      ],
      skills: ['React', 'JavaScript', 'Tailwind CSS', 'TypeScript', 'HTML5', 'CSS3', 'Git'],
      featured: true,
    },
    {
      title: 'Backend Node.js Architect',
      company: company2._id,
      recruiter: recruiter2._id,
      category: 'Backend Engineering',
      location: 'New York, NY',
      jobType: 'Full-time',
      experienceMin: 3,
      experienceMax: 7,
      salaryMin: 130000,
      salaryMax: 175000,
      description:
        'Lead API design, distributed caching, and microservices reliability for high-throughput financial event streams.',
      requirements: [
        'Deep expertise in Node.js, Express.js, PostgreSQL, Redis, and Microservices',
        'Production knowledge of AWS, Docker, and Kubernetes',
      ],
      skills: ['Node.js', 'Express.js', 'PostgreSQL', 'Redis', 'Microservices', 'AWS', 'Kubernetes'],
      featured: true,
    },
    {
      title: 'Cloud & DevOps Engineer',
      company: company1._id,
      recruiter: recruiter1._id,
      category: 'Cloud & DevOps',
      location: 'Remote',
      jobType: 'Remote',
      experienceMin: 2,
      experienceMax: 6,
      salaryMin: 95000,
      salaryMax: 135000,
      description:
        'Automate infrastructure provisioning, Kubernetes orchestration, and observability across multi-region AWS clusters.',
      requirements: [
        'Experience with AWS, Terraform, Docker, Kubernetes, Linux, and GitHub Actions',
        'Strong scripting and CI/CD automation skills',
      ],
      skills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux', 'Nginx'],
      featured: false,
    },
    {
      title: 'Software Engineering Intern (Full Stack)',
      company: company1._id,
      recruiter: recruiter1._id,
      category: 'Software Engineering',
      location: 'Bengaluru, India',
      jobType: 'Internship',
      experienceMin: 0,
      experienceMax: 1,
      salaryMin: 18000,
      salaryMax: 30000,
      description:
        '6-month engineering internship working alongside senior engineers on React interfaces, Express REST endpoints, and MongoDB schemas.',
      requirements: [
        'Final-year CS/IT student with solid React, JavaScript, Node.js, and MongoDB fundamentals',
        'Familiarity with Git and Agile workflows',
      ],
      skills: ['React', 'JavaScript', 'Node.js', 'MongoDB', 'Git', 'REST API'],
      featured: true,
    },
    {
      title: 'Data Analyst (Python & SQL)',
      company: company2._id,
      recruiter: recruiter2._id,
      category: 'AI & Data Science',
      location: 'Austin, TX',
      jobType: 'Full-time',
      experienceMin: 1,
      experienceMax: 3,
      salaryMin: 70000,
      salaryMax: 98000,
      description:
        'Turn raw transactional datasets into executive insights using SQL, Python, Pandas, and interactive BI dashboards.',
      requirements: [
        'Strong proficiency in SQL, Python, Pandas, NumPy, and Data Visualization',
        'Experience presenting findings to product and finance stakeholders',
      ],
      skills: ['SQL', 'Python', 'Pandas', 'NumPy', 'Data Analysis', 'Data Visualization'],
      featured: false,
    },
    {
      title: 'UI/UX Product Designer',
      company: company1._id,
      recruiter: recruiter1._id,
      category: 'Design & Product',
      location: 'Remote',
      jobType: 'Contract',
      experienceMin: 2,
      experienceMax: 5,
      salaryMin: 65000,
      salaryMax: 95000,
      description:
        'Own end-to-end user flows, design systems, and high-fidelity Figma prototypes for enterprise recruitment workflows.',
      requirements: [
        'Portfolio showcasing B2B SaaS design systems in Figma',
        'Strong understanding of accessibility, Tailwind CSS grid systems, and UX research',
      ],
      skills: ['Figma', 'UI/UX Design', 'Tailwind CSS', 'Agile'],
      featured: false,
    },
    {
      title: 'QA Automation Engineer',
      company: company2._id,
      recruiter: recruiter2._id,
      category: 'Testing & Security',
      location: 'Toronto, Canada',
      jobType: 'Full-time',
      experienceMin: 1,
      experienceMax: 4,
      salaryMin: 75000,
      salaryMax: 105000,
      description:
        'Build comprehensive end-to-end and API test suites using Playwright, Cypress, Jest, and Postman in CI/CD.',
      requirements: [
        'Hands-on automation with Playwright or Cypress and Jest',
        'API testing expertise with Postman and CI/CD pipelines',
      ],
      skills: ['Playwright', 'Cypress', 'Jest', 'Postman', 'JavaScript', 'CI/CD'],
      featured: false,
    },
    {
      title: 'React Native Mobile Developer',
      company: company1._id,
      recruiter: recruiter1._id,
      category: 'Mobile Development',
      location: 'Hyderabad, India',
      jobType: 'Full-time',
      experienceMin: 2,
      experienceMax: 5,
      salaryMin: 80000,
      salaryMax: 120000,
      description:
        'Build cross-platform iOS and Android talent apps with React Native, TypeScript, Redux, and REST APIs.',
      requirements: [
        'Experience shipping React Native apps with TypeScript and Redux',
        'Strong knowledge of REST APIs and mobile performance optimization',
      ],
      skills: ['React Native', 'React', 'TypeScript', 'Redux', 'REST API', 'Git'],
      featured: true,
    },
  ];

  const createdJobs = await Job.insertMany(jobsData);

  // 4. Create Sample Applications & Saved Jobs
  await Application.create({
    job: createdJobs[0]._id,
    applicant: seeker1._id,
    recruiter: recruiter1._id,
    coverLetter: 'I have built multiple full-stack MERN projects and am excited to contribute to TechNova Cloud.',
    status: 'shortlisted',
    aiMatchScore: 76,
    aiMatchDetails: {
      skillScore: 71,
      tfidfScore: 78,
      experienceScore: 100,
      matchedSkills: ['React', 'JavaScript', 'Node.js', 'Express.js', 'MongoDB'],
      missingSkills: ['Docker', 'AWS'],
      recommendation: 'Good Match',
      explanation: 'Matched 5 of 7 key job skills (Skill overlap: 71%, Text similarity: 78%, Experience fit: 100%).',
    },
  });
  await Job.findByIdAndUpdate(createdJobs[0]._id, { applicantsCount: 1 });

  await Application.create({
    job: createdJobs[1]._id,
    applicant: seeker2._id,
    recruiter: recruiter2._id,
    coverLetter: 'Over 3 years shipping production NLP models in Python, spaCy, and FastAPI.',
    status: 'interview',
    aiMatchScore: 94,
    aiMatchDetails: {
      skillScore: 100,
      tfidfScore: 80,
      experienceScore: 100,
      matchedSkills: ['Python', 'FastAPI', 'NLP', 'spaCy', 'Scikit-learn', 'Machine Learning', 'Docker'],
      missingSkills: [],
      recommendation: 'Strong Match',
      explanation: 'Matched 7 of 7 key job skills (Skill overlap: 100%, Text similarity: 80%, Experience fit: 100%).',
    },
  });
  await Job.findByIdAndUpdate(createdJobs[1]._id, { applicantsCount: 1 });

  await SavedJob.create({ user: seeker1._id, job: createdJobs[2]._id });
  await SavedJob.create({ user: seeker1._id, job: createdJobs[5]._id });

  // 5. Notifications & Activity Log
  await Notification.insertMany([
    {
      user: seeker1._id,
      title: 'Shortlisted for Full Stack Developer (MERN)',
      message: 'TechNova Cloud shortlisted your application based on a 76% AI match score.',
      type: 'status_update',
    },
    {
      user: recruiter1._id,
      title: 'New High-Match Applicant',
      message: 'Aarav Patel applied to Full Stack Developer (MERN).',
      type: 'application',
    },
  ]);

  await ActivityLog.insertMany([
    {
      actor: admin._id,
      actorRole: 'admin',
      action: 'SYSTEM_SEEDED',
      targetType: 'System',
      details: 'Initialized SmartHire demo accounts, verified companies, and 10 active job listings.',
    },
    {
      actor: recruiter1._id,
      actorRole: 'recruiter',
      action: 'JOB_CREATED',
      targetType: 'Job',
      details: 'Posted Full Stack Developer (MERN) at TechNova Cloud',
    },
    {
      actor: seeker1._id,
      actorRole: 'jobseeker',
      action: 'JOB_APPLIED',
      targetType: 'Application',
      details: 'Aarav Patel applied to Full Stack Developer (MERN)',
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo Accounts (Password for all: Password123!):');
  console.log('  Job Seeker: aarav@smarthire.ai');
  console.log('  Recruiter:  recruiter@technova.io');
  console.log('  Admin:      admin@smarthire.ai');

  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
