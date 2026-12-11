'use strict';

const QRCode = require('qrcode');

/**
 * Genera un Data URL de QR para una hoja de respuestas.
 * Payload: { examId, lessonId, studentId, academyId }
 */
exports.generateDataUrl = async (payload) => {
  return QRCode.toDataURL(JSON.stringify(payload), {
    width: 300,
    margin: 2,
    color: { dark: '#000000', light: '#FFFFFF' },
  });
};

/**
 * Genera un buffer PNG del QR (útil para incrustar en PDF).
 */
exports.generateBuffer = async (payload) => {
  return QRCode.toBuffer(JSON.stringify(payload), {
    width: 300,
    margin: 2,
    color: { dark: '#000000', light: '#FFFFFF' },
  });
};

module.exports = exports;
