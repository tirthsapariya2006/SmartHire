const express = require('express');
const { getMyCompany, upsertMyCompany } = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('recruiter', 'admin'));
router.get('/mine', getMyCompany);
router.put('/mine', upsertMyCompany);

module.exports = router;
