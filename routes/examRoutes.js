'use strict';

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { tenantMiddleware, requireAcademyMembership } = require('../middlewares/tenantMiddleware');
const { requireRole, requirePermission } = require('../middlewares/permissionMiddleware');
const {
  list,
  create,
  getById,
  generateQr,
  update,
  delete: remove,
} = require('../controllers/examController');

router.use(authMiddleware);
router.use(tenantMiddleware);
router.use(requireAcademyMembership);

router.get('/', list);
router.post('/', requireRole('superadmin', 'admin', 'teacher'), requirePermission('create_exams'), create);
router.get('/:id', getById);
router.post('/:id/qr', requireRole('superadmin', 'admin', 'teacher'), requirePermission('create_exams'), generateQr);
router.put('/:id', requireRole('superadmin', 'admin', 'teacher'), requirePermission('create_exams'), update);
router.delete('/:id', requireRole('superadmin', 'admin'), remove);

module.exports = router;
