'use strict';

const QRCode = require('qrcode');
const { Exam, Lesson, User } = require('../models');

/**
 * Genera URL de QR para una hoja de respuestas.
 * Payload: { examId, lessonId, studentId, academyId }
 */
const generateQrUrl = async (payload) => {
  const qrPayload = JSON.stringify(payload);
  const dataUrl = await QRCode.toDataURL(qrPayload, {
    width: 300,
    margin: 2,
    color: { dark: '#000000', light: '#FFFFFF' },
  });
  return dataUrl;
};

/**
 * Listar exámenes de la academia (opcional filtrar por lección).
 */
exports.list = async (req, res, next) => {
  try {
    const { lessonId, type } = req.query;
    const where = { academyId: req.academy.id };
    if (lessonId) where.lessonId = lessonId;
    if (type) where.type = type;

    const exams = await Exam.findAll({
      where,
      include: [
        { association: 'lesson', attributes: ['id', 'title', 'subjectId'] },
        { association: 'teacher', attributes: ['id', 'name', 'signatureUrl'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ success: true, exams });
  } catch (error) {
    next(error);
  }
};

/**
 * Crear examen/prueba escrita asociado a una lección o simulacro general.
 */
exports.create = async (req, res, next) => {
  try {
    const { lessonId, title, type, description, maxScore, isPublished, teacherId } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'title es obligatorio.' });
    }

    // Si es prueba de lección, validar que la lección pertenezca a la academia
    if (lessonId) {
      const lesson = await Lesson.findOne({ where: { id: lessonId, academyId: req.academy.id } });
      if (!lesson) {
        return res.status(404).json({ success: false, message: 'Lección no encontrada en esta academia.' });
      }
      if (req.user.role === 'teacher') {
        const teacher = await User.findByPk(req.user.id, {
          include: [{ association: 'subjects', attributes: ['id'], through: { attributes: [] } }],
        });
        if (!teacher?.subjects?.some((s) => s.id === lesson.subjectId)) {
          return res.status(403).json({
            success: false,
            message: 'No tienes asignada la materia de esta lección para crear pruebas.',
          });
        }
      }
    }

    const examType = type || (lessonId ? 'lesson_exam' : 'mock_exam');
    const examMaxScore = lessonId ? 100 : 500;

    const exam = await Exam.create({
      academyId: req.academy.id,
      lessonId: lessonId || null,
      teacherId: teacherId || req.user.id,
      title,
      type: examType,
      description,
      maxScore: maxScore || examMaxScore,
      isPublished: isPublished === true,
    });

    return res.status(201).json({ success: true, message: 'Examen creado.', exam });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener examen por ID con preguntas y opciones.
 */
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const exam = await Exam.findOne({
      where: { id, academyId: req.academy.id },
      include: [
        { association: 'lesson', attributes: ['id', 'title', 'subjectId'] },
        {
          association: 'questions',
          include: [{ association: 'options' }],
          order: [['order', 'ASC']],
        },
        { association: 'teacher', attributes: ['id', 'name', 'signatureUrl'] },
      ],
    });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
    }
    return res.json({ success: true, exam });
  } catch (error) {
    next(error);
  }
};

/**
 * Generar y asociar QR al examen (para hoja de respuestas).
 */
exports.generateQr = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { studentId } = req.body;

    const exam = await Exam.findOne({ where: { id, academyId: req.academy.id } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
    }

    const payload = {
      examId: exam.id,
      lessonId: exam.lessonId,
      studentId: studentId || null,
      academyId: exam.academyId,
    };

    const qrDataUrl = await generateQrUrl(payload);

    await exam.update({ qrCodeUrl: qrDataUrl });

    return res.json({
      success: true,
      message: 'QR generado.',
      qrCodeUrl: qrDataUrl,
      payload,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar examen.
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const exam = await Exam.findOne({ where: { id, academyId: req.academy.id } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
    }

    const { title, description, maxScore, isPublished } = req.body;
    const updateData = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (maxScore) updateData.maxScore = maxScore;
    if (isPublished !== undefined) updateData.isPublished = isPublished;

    await exam.update(updateData);

    return res.json({ success: true, message: 'Examen actualizado.', exam });
  } catch (error) {
    next(error);
  }
};

/**
 * Borrado lógico de examen.
 */
exports.delete = async (req, res, next) => {
  try {
    const { id } = req.params;
    const exam = await Exam.findOne({ where: { id, academyId: req.academy.id } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
    }

    await exam.destroy();

    return res.json({ success: true, message: 'Examen eliminado (borrado lógico).' });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;
