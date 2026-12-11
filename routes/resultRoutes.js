'use strict';

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { tenantMiddleware, requireAcademyMembership } = require('../middlewares/tenantMiddleware');
const { requireRole, requirePermission } = require('../middlewares/permissionMiddleware');
const {
  create,
  list,
  getByStudent,
  downloadReport,
} = require('../controllers/resultController');

router.use(authMiddleware);
router.use(tenantMiddleware);
router.use(requireAcademyMembership);

router.post('/', requireRole('superadmin', 'admin', 'teacher'), requirePermission('grade_with_qr'), create);
router.get('/', requireRole('superadmin', 'admin', 'teacher'), requirePermission('download_reports'), list);
router.get('/student/:studentId', getByStudent);
router.get('/student/:studentId/report', downloadReport);

module.exports = router;
