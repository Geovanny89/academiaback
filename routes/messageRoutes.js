'use strict';

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/authMiddleware');
const { tenantMiddleware, requireAcademyMembership } = require('../middlewares/tenantMiddleware');
const { requireRole } = require('../middlewares/permissionMiddleware');
const {
  create,
  conversation,
  contacts,
} = require('../controllers/messageController');

router.use(authMiddleware);
router.use(tenantMiddleware);
router.use(requireAcademyMembership);
router.use(requireRole('superadmin', 'admin', 'teacher', 'student'));

router.post('/', create);
router.get('/conversation/:userId', conversation);
router.get('/contacts', contacts);

module.exports = router;
