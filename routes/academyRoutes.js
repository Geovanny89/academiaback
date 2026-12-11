'use strict';

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { requireRole } = require('../middlewares/permissionMiddleware');
const {
  list,
  create,
  getBySlug,
  update,
  toggleStatus,
} = require('../controllers/academyController');

// Publico: validar slug de academia (tenant)
router.get('/slug/:slug', getBySlug);

// Solo superadmin
router.use(authMiddleware);
router.get('/', list);
router.post('/', requireRole('superadmin'), create);
router.put('/:id', requireRole('superadmin'), update);
router.patch('/:id/status', requireRole('superadmin'), toggleStatus);

module.exports = router;
