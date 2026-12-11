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
  update,
  delete: remove,
} = require('../controllers/lessonController');

router.use(authMiddleware);
router.use(tenantMiddleware);
router.use(requireAcademyMembership);

router.get('/', list);
router.post('/', requireRole('superadmin', 'admin', 'teacher'), requirePermission('create_lessons'), create);
router.get('/:id', getById);
router.put('/:id', requireRole('superadmin', 'admin', 'teacher'), requirePermission('create_lessons'), update);
router.delete('/:id', requireRole('superadmin', 'admin', 'teacher'), requirePermission('create_lessons'), remove);

module.exports = router;
