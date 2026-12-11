const express = require('express');
const {
  uploadAndAnalyzeResume,
  reanalyzeResume,
  getMyResumes,
  getLatestResumeReport,
  deleteResume,
  downloadResume,
} = require('../controllers/resumeController');
const { protect, authorize } = require('../middleware/auth');
const { uploadResume } = require('../middleware/upload');

const router = express.Router();

router.post('/upload', protect, authorize('jobseeker'), uploadResume.single('resume'), uploadAndAnalyzeResume);
router.get('/mine', protect, authorize('jobseeker'), getMyResumes);
router.get('/latest', protect, authorize('jobseeker'), getLatestResumeReport);
router.post('/:id/reanalyze', protect, authorize('jobseeker'), reanalyzeResume);
router.get('/:id/download', protect, downloadResume);
router.delete('/:id', protect, authorize('jobseeker'), deleteResume);

module.exports = router;
