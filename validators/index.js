'use strict';

/**
 * Validadores reutilizables para el backend.
 * Pueden ser usados con express-validator o de forma manual.
 */

const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');

const validateSlug = (slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '');

const validateRole = (role) =>
  ['superadmin', 'admin', 'teacher', 'student'].includes(role);

const validateStatus = (status) => ['active', 'suspended', 'blocked'].includes(status);

const validateAcademyStatus = (status) => ['active', 'suspended'].includes(status);

module.exports = {
  validateEmail,
  validateSlug,
  validateRole,
  validateStatus,
  validateAcademyStatus,
};
