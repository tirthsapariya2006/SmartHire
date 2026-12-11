const express = require('express');
const {
  getAdminOverview,
  getUsers,
  toggleUserStatus,
  deleteUser,
  getRecruiters,
  verifyRecruiterCompany,
  getAdminJobs,
  updateJobModerationStatus,
  getSystemActivity,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/overview', getAdminOverview);
router.get('/users', getUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.delete('/users/:id', deleteUser);
router.get('/recruiters', getRecruiters);
router.patch('/recruiters/:id/verify', verifyRecruiterCompany);
router.get('/jobs', getAdminJobs);
router.patch('/jobs/:id/status', updateJobModerationStatus);
router.get('/activity', getSystemActivity);

module.exports = router;
