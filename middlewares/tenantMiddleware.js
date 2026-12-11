'use strict';

const { Academy } = require('../models');

/**
 * Middleware multi-tenant por slug.
 * Valida que la academia exista, esté activa y la adjienta a req.academy.
 * Se espera el slug por query param (?slug=...) o por header (x-academy-slug).
 */
const tenantMiddleware = async (req, res, next) => {
  try {
    const slug = req.query.slug || req.headers['x-academy-slug'] || req.body.slug;

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere el slug de la academia (parámetro ?slug= o header x-academy-slug).',
      });
    }

    const academy = await Academy.findOne({ where: { slug, status: 'active' } });

    if (!academy) {
      return res.status(404).json({
        success: false,
        message: 'Academia no encontrada o suspendida.',
      });
    }

    req.academy = academy.toJSON ? academy.toJSON() : academy;
    // Forzar academyId en el cuerpo para controllers que lo usen
    if (!req.body.academyId) req.body.academyId = req.academy.id;

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware de pertenencia: verifica que el usuario autenticado pertenezca a la academia
 * identificada por el slug, o sea superadmin.
 */
const requireAcademyMembership = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
    }

    if (req.user.role === 'superadmin') {
      return next();
    }

    if (!req.academy) {
      return res.status(400).json({ success: false, message: 'Contexto de academia no definido.' });
    }

    if (req.user.academyId !== req.academy.id) {
      return res.status(403).json({
        success: false,
        message: 'No tienes acceso a esta academia.',
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { tenantMiddleware, requireAcademyMembership };
