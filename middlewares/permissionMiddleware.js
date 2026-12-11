'use strict';

/**
 * Middleware de permisos granulares para profesores.
 * Los permisos se almacenan en user.permissions (JSONB).
 * Permisos soportados:
 *   manage_subjects, create_lessons, create_exams, grade_with_qr, download_reports
 */
const requirePermission = (permission) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
      }

      // superadmin y admin tienen acceso total
      if (['superadmin', 'admin'].includes(req.user.role)) {
        return next();
      }

      const permissions = req.user.permissions || {};

      if (!permissions[permission]) {
        return res.status(403).json({
          success: false,
          message: `No tienes el permiso requerido: ${permission}.`,
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware que restringe el acceso a roles específicos.
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'No tienes el rol necesario para realizar esta acción.',
      });
    }

    next();
  };
};

module.exports = { requirePermission, requireRole };
