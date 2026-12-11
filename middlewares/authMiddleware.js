'use strict';

const jwt = require('jsonwebtoken');
const { User } = require('../models');

/**
 * Middleware de autenticación JWT.
 * Valida el token y adjunta el usuario autenticado a req.user.
 */
const authMiddleware = async (req, res, next) => {
  try {
    let token = null;

    // Soporta Authorization: Bearer <token>
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Acceso denegado. No se proporcionó token de autenticación.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] },
      include: [{ association: 'academy', attributes: ['id', 'name', 'slug', 'status'] }],
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token inválido: usuario no encontrado.',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Tu cuenta está bloqueada. Contacta al administrador de la academia.',
      });
    }

    req.user = user.toJSON ? user.toJSON() : user;
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Token inválido.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expirado. Vuelve a iniciar sesión.' });
    }
    next(error);
  }
};

module.exports = { authMiddleware };
