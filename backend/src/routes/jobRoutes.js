const express = require('express');
const { body } = require('express-validator');
const {
  getPublicStats,
  getJobs,
  getRecruiterJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  toggleSaveJob,
  getSavedJobs,
} = require('../controllers/jobController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/stats/public', getPublicStats);
router.get('/saved/mine', protect, authorize('jobseeker'), getSavedJobs);
router.get('/recruiter/mine', protect, authorize('recruiter', 'admin'), getRecruiterJobs);

router.get('/', optionalAuth, getJobs);
router.get('/:id', optionalAuth, getJobById);

router.post(
  '/',
  protect,
  authorize('recruiter', 'admin'),
  [
    body('title').trim().notEmpty().withMessage('Job title is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('description').trim().isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),
  ],
  createJob
);

router.put('/:id', protect, authorize('recruiter', 'admin'), updateJob);
router.delete('/:id', protect, authorize('recruiter', 'admin'), deleteJob);
router.post('/:id/save', protect, authorize('jobseeker'), toggleSaveJob);

module.exports = router;
