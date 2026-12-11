'use strict';

const { User, Subject } = require('../models');

const USER_PUBLIC_INCLUDES = [
  { association: 'subjects', attributes: ['id', 'name', 'area'], through: { attributes: [] } },
];

const syncTeacherSubjects = async (user, role, subjectIds, academyId) => {
  if (role !== 'teacher') {
    await user.setSubjects([]);
    return;
  }
  if (!Array.isArray(subjectIds)) return;
  if (subjectIds.length === 0) {
    await user.setSubjects([]);
    return;
  }
  const validSubjects = await Subject.findAll({
    where: { id: subjectIds, academyId },
    attributes: ['id'],
  });
  await user.setSubjects(validSubjects);
};

/**
 * Crear usuario dentro de la academia actual (solo admin o superadmin).
 */
exports.create = async (req, res, next) => {
  try {
    const { name, documentId, email, password, role, photoUrl, signatureUrl, permissions, status, subjectIds } = req.body;

    if (!name || !documentId || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'name, documentId, email y password son obligatorios.',
      });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'El correo ya está registrado.' });
    }

    const allowedRoles = req.user.role === 'superadmin'
      ? ['superadmin', 'admin', 'teacher', 'student']
      : ['admin', 'teacher', 'student'];
    const userRole = allowedRoles.includes(role) ? role : 'student';

    const user = await User.create({
      academyId: req.academy.id,
      name,
      documentId,
      email,
      password,
      role: userRole,
      photoUrl: photoUrl || null,
      signatureUrl: signatureUrl || null,
      permissions: permissions || {},
      status: status === 'blocked' ? 'blocked' : 'active',
    });

    await syncTeacherSubjects(user, userRole, subjectIds, req.academy.id);

    const created = await User.findByPk(user.id, {
      attributes: { exclude: ['password'] },
      include: USER_PUBLIC_INCLUDES,
    });
    return res.status(201).json({ success: true, message: 'Usuario creado exitosamente.', user: created });
  } catch (error) {
    next(error);
  }
};

/**
 * Listar usuarios de la academia actual (con filtros opcionales por rol/estado).
 */
exports.list = async (req, res, next) => {
  try {
    const { role, status, page = 1, limit = 20 } = req.query;
    const where = { academyId: req.academy.id };
    if (role) where.role = role;
    if (status) where.status = status;

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: users } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      include: USER_PUBLIC_INCLUDES,
      distinct: true,
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });

    return res.json({ success: true, users, total: count, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener un usuario por ID (debe pertenecer a la misma academia o ser superadmin).
 */
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: [
        { association: 'academy', attributes: ['id', 'name', 'slug'] },
        ...USER_PUBLIC_INCLUDES,
      ],
    });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    if (req.user.role !== 'superadmin' && user.academyId !== req.academy.id) {
      return res.status(403).json({ success: false, message: 'No tienes acceso a este usuario.' });
    }

    return res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar usuario (perfil o administrado por admin).
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    if (req.user.role !== 'superadmin' && req.user.role !== 'admin' && req.user.id !== id) {
      return res.status(403).json({ success: false, message: 'No puedes editar este usuario.' });
    }

    const { name, documentId, email, password, role, photoUrl, signatureUrl, permissions, status, subjectIds } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (documentId) updateData.documentId = documentId;
    if (email) updateData.email = email;
    if (password) updateData.password = password;
    if (photoUrl !== undefined) updateData.photoUrl = photoUrl;
    if (signatureUrl !== undefined) updateData.signatureUrl = signatureUrl;
    if (permissions !== undefined) updateData.permissions = permissions;
    if (status) updateData.status = status;

    // Solo admin/superadmin pueden cambiar rol
    if (role && ['superadmin', 'admin'].includes(req.user.role)) {
      if (role === 'superadmin' && req.user.role !== 'superadmin') {
        return res.status(403).json({ success: false, message: 'Solo un superadmin puede asignar el rol superadmin.' });
      }
      updateData.role = role;
    }

    await user.update(updateData);

    if (['superadmin', 'admin'].includes(req.user.role) && subjectIds !== undefined) {
      await syncTeacherSubjects(user, updateData.role || user.role, subjectIds, req.academy.id);
    }

    const updated = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: USER_PUBLIC_INCLUDES,
    });
    return res.json({ success: true, message: 'Usuario actualizado.', user: updated });
  } catch (error) {
    next(error);
  }
};

/**
 * Bloquear/desbloquear usuario (solo admin de la academia o superadmin).
 */
exports.toggleStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    if (req.user.role !== 'superadmin' && user.academyId !== req.academy.id) {
      return res.status(403).json({ success: false, message: 'No tienes acceso a este usuario.' });
    }

    await user.update({ status: user.status === 'active' ? 'blocked' : 'active' });

    return res.json({ success: true, message: `Usuario ${user.status}.`, user });
  } catch (error) {
    next(error);
  }
};
