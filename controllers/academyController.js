'use strict';

const { Academy } = require('../models');

/**
 * Listar academias activas (solo superadmin).
 */
exports.list = async (req, res, next) => {
  try {
    const where = req.user.role === 'superadmin' ? {} : { status: 'active' };
    const academies = await Academy.findAll({
      where,
      attributes: ['id', 'name', 'slug', 'logoUrl', 'status', 'createdAt'],
      order: [['createdAt', 'DESC']],
    });
    return res.json({ success: true, academies });
  } catch (error) {
    next(error);
  }
};

/**
 * Crear academia (solo superadmin).
 */
exports.create = async (req, res, next) => {
  try {
    const { name, slug, logoUrl, status } = req.body;

    if (!name || !slug) {
      return res.status(400).json({ success: false, message: 'name y slug son obligatorios.' });
    }

    const academy = await Academy.create({ name, slug, logoUrl, status: status || 'active' });

    return res.status(201).json({ success: true, message: 'Academia creada.', academy });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener academia por slug (público para validar tenant).
 */
exports.getBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const academy = await Academy.findOne({ where: { slug, status: 'active' } });
    if (!academy) {
      return res.status(404).json({ success: false, message: 'Academia no encontrada o suspendida.' });
    }
    return res.json({ success: true, academy });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar academia (solo superadmin o admin de la propia academia).
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const academy = await Academy.findByPk(id);
    if (!academy) {
      return res.status(404).json({ success: false, message: 'Academia no encontrada.' });
    }

    const { name, slug, logoUrl, status } = req.body;
    await academy.update({ name, slug, logoUrl, status });

    return res.json({ success: true, message: 'Academia actualizada.', academy });
  } catch (error) {
    next(error);
  }
};

/**
 * Suspender/restaurar academia (borrado lógico suave vía status).
 */
exports.toggleStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const academy = await Academy.findByPk(id);
    if (!academy) {
      return res.status(404).json({ success: false, message: 'Academia no encontrada.' });
    }

    await academy.update({ status: academy.status === 'active' ? 'suspended' : 'active' });

    return res.json({ success: true, message: `Academia ${academy.status}.`, academy });
  } catch (error) {
    next(error);
  }
};
