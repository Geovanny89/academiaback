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
  toggleStatus,
} = require('../controllers/userController');

// Contexto de academia obligatorio (slug)
router.use(authMiddleware);
router.use(tenantMiddleware);
router.use(requireAcademyMembership);

router.get('/', list);
router.post('/', requireRole('superadmin', 'admin'), create);
router.get('/:id', getById);
router.put('/:id', update);
router.patch('/:id/status', requireRole('superadmin', 'admin'), toggleStatus);

module.exports = router;
