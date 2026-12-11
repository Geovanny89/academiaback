'use strict';

/**
 * Middleware centralizado de manejo de errores.
 * Devuelve respuestas JSON consistentes y nunca expende stack traces en producción.
 */
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  const response = {
    success: false,
    message: err.message || 'Error interno del servidor.',
  };

  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    response.errors = err.errors || null;
  }

  // Errores de validación de Sequelize
  if (err.name === 'SequelizeValidationError') {
    response.message = 'Error de validación.';
    response.errors = err.errors.map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json(response);
  }

  // Errores de llave foránea única
  if (err.name === 'SequelizeUniqueConstraintError') {
    response.message = 'Ya existe un registro con ese valor único.';
    response.errors = err.errors.map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(409).json(response);
  }

  // Errores de llave foránea
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({
      success: false,
      message: 'Referencia inválida: el registro relacionado no existe.',
    });
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
