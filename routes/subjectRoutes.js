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
  icfesAreas,
  assignTeacher,
  getTeachers,
} = require('../controllers/subjectController');

router.use(authMiddleware);
router.use(tenantMiddleware);
router.use(requireAcademyMembership);

router.get('/', list);
router.get('/icfes-areas', icfesAreas);
router.post('/', requireRole('superadmin', 'admin'), requirePermission('manage_subjects'), create);
router.get('/:id', getById);
router.get('/:id/teachers', requireRole('superadmin', 'admin'), getTeachers);
router.post('/:id/assign-teacher', requireRole('superadmin', 'admin'), requirePermission('manage_subjects'), assignTeacher);
router.put('/:id', requireRole('superadmin', 'admin'), requirePermission('manage_subjects'), update);
router.delete('/:id', requireRole('superadmin', 'admin'), requirePermission('manage_subjects'), remove);

module.exports = router;
