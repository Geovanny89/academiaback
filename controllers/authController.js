'use strict';

const jwt = require('jsonwebtoken');
const { User, Academy } = require('../models');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, academyId: user.academyId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * Registro de usuario (solo superadmin puede crear otros superadmin/admin;
 * cualquier usuario autenticado puede registrarse si conoce el slug de una academia activa).
 */
exports.register = async (req, res, next) => {
  try {
    const { name, documentId, email, password, role, academySlug } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'name, email y password son obligatorios.' });
    }

    let academy = null;
    if (academySlug) {
      academy = await Academy.findOne({ where: { slug: academySlug, status: 'active' } });
      if (!academy) {
        return res.status(404).json({ success: false, message: 'Academia no encontrada o suspendida.' });
      }
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'El correo ya está registrado.' });
    }

    const userRole = role && ['superadmin', 'admin', 'teacher', 'student'].includes(role) ? role : 'student';

    const user = await User.create({
      name,
      documentId: documentId || '',
      email,
      password,
      role: userRole,
      academyId: academy ? academy.id : null,
      status: 'active',
    });

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        academyId: user.academyId,
        academy: academy ? { id: academy.id, name: academy.name, slug: academy.slug, status: academy.status } : null,
        photoUrl: user.photoUrl,
        signatureUrl: user.signatureUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Inicio de sesión.
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email y contraseña son obligatorios.' });
    }

    const user = await User.findOne({
      where: { email },
      include: [
        { association: 'academy', attributes: ['id', 'name', 'slug', 'status'] },
        { association: 'subjects', attributes: ['id', 'name', 'area'], through: { attributes: [] } },
      ],
    });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Credenciales inválidas.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Credenciales inválidas.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Cuenta bloqueada. Contacta al administrador.' });
    }

    const token = generateToken(user);

    return res.json({
      success: true,
      message: 'Inicio de sesión exitoso.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        academyId: user.academyId,
        academy: user.academy || null,
        photoUrl: user.photoUrl,
        signatureUrl: user.signatureUrl,
        permissions: user.permissions,
        subjects: user.subjects || [],
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener perfil del usuario autenticado.
 */
exports.me = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [
        { association: 'academy', attributes: ['id', 'name', 'slug', 'status', 'logoUrl'] },
        { association: 'subjects', attributes: ['id', 'name', 'area'], through: { attributes: [] } },
      ],
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    return res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};
