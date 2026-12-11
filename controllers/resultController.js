'use strict';

const { ExamResult, Exam, Question, Option, User } = require('../models');
const pdfService = require('../services/pdfService');

/**
 * Calcular automáticamente la nota de un examen desde las respuestas del estudiante.
 * Escala 0-100 para lección, 0-500 para simulacro.
 */
const calculateScore = async (examId, answers) => {
  const exam = await Exam.findByPk(examId);
  const questions = await Question.findAll({
    where: { examId },
    include: [{ association: 'options', where: { isCorrect: true } }],
  });

  let correctAnswers = 0;
  let totalScore = 0;
  let totalQuestions = questions.length;

  questions.forEach((question) => {
    const studentAnswer = answers[question.id];
    const correctOption = question.options.find((o) => o.isCorrect);
    const isCorrect = studentAnswer && correctOption && studentAnswer === correctOption.label;

    if (isCorrect) {
      correctAnswers += 1;
      totalScore += parseFloat(question.score) || 0;
    }
  });

  const percentage = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
  const passed = percentage >= 60;

  // Si es simulacro, escalar a 500; si es lección, a 100
  const maxScore = exam.type === 'mock_exam' ? 500 : 100;
  const scaledScore = totalQuestions > 0 ? (totalScore / questions.reduce((sum, q) => sum + (parseFloat(q.score) || 0), 0)) * maxScore : 0;

  return {
    totalScore: parseFloat(scaledScore.toFixed(2)),
    maxScore,
    percentage: parseFloat(percentage.toFixed(2)),
    passed,
    correctAnswers,
    totalQuestions,
    answers,
  };
};

/**
 * Guardar resultado de examen (calificado automáticamente).
 */
exports.create = async (req, res, next) => {
  try {
    const { examId, studentId, answers, lessonId } = req.body;

    if (!examId || !studentId) {
      return res.status(400).json({ success: false, message: 'examId y studentId son obligatorios.' });
    }

    const exam = await Exam.findOne({ where: { id: examId } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
    }

    // Evitar duplicados: un estudiante solo tiene un resultado por examen
    const existing = await ExamResult.findOne({ where: { examId, studentId } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Ya existe un resultado para este estudiante y examen.' });
    }

    const calculation = await calculateScore(examId, answers || {});

    const result = await ExamResult.create({
      academyId: exam.academyId,
      examId,
      lessonId: lessonId || exam.lessonId || null,
      studentId,
      teacherId: req.user.id,
      totalScore: calculation.totalScore,
      maxScore: calculation.maxScore,
      percentage: calculation.percentage,
      passed: calculation.passed,
      answers: calculation.answers,
      correctAnswers: calculation.correctAnswers,
      totalQuestions: calculation.totalQuestions,
      gradedAt: new Date(),
    });

    const created = await ExamResult.findByPk(result.id, {
      include: [
        { association: 'student', attributes: ['id', 'name', 'photoUrl', 'documentId'] },
        { association: 'exam', attributes: ['id', 'title', 'type', 'maxScore'] },
      ],
    });

    return res.status(201).json({ success: true, message: 'Examen calificado automáticamente.', result: created });
  } catch (error) {
    next(error);
  }
};

/**
 * Listar resultados de la academia con filtros.
 */
exports.list = async (req, res, next) => {
  try {
    const { examId, lessonId, studentId, passed, page = 1, limit = 20 } = req.query;
    const where = { academyId: req.academy.id };
    if (examId) where.examId = examId;
    if (lessonId) where.lessonId = lessonId;
    if (studentId) where.studentId = studentId;
    if (passed !== undefined) where.passed = passed === 'true';

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: results } = await ExamResult.findAndCountAll({
      where,
      include: [
        { association: 'student', attributes: ['id', 'name', 'photoUrl', 'documentId'] },
        {
          association: 'exam',
          attributes: ['id', 'title', 'type'],
          include: [
            {
              association: 'lesson',
              attributes: ['id', 'title'],
              include: [{ association: 'subject', attributes: ['id', 'name', 'area'] }],
            },
          ],
        },
        { association: 'teacher', attributes: ['id', 'name', 'signatureUrl'] },
      ],
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });

    return res.json({ success: true, results, total: count, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener resultados de un estudiante (para boletín).
 */
exports.getByStudent = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (req.user.role === 'student' && req.user.id !== studentId) {
      return res.status(403).json({ success: false, message: 'Solo puedes consultar tus propias calificaciones.' });
    }

    const results = await ExamResult.findAll({
      where: { academyId: req.academy.id, studentId },
      include: [
        { association: 'exam', attributes: ['id', 'title', 'type', 'maxScore'] },
        {
          association: 'lesson',
          attributes: ['id', 'title'],
          include: [{ association: 'subject', attributes: ['id', 'name', 'area'] }],
        },
        { association: 'teacher', attributes: ['id', 'name', 'signatureUrl'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ success: true, results });
  } catch (error) {
    next(error);
  }
};

/**
 * Descargar boletín PDF de un estudiante.
 */
exports.downloadReport = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (req.user.role === 'student' && req.user.id !== studentId) {
      return res.status(403).json({ success: false, message: 'Solo puedes descargar tu propio boletín.' });
    }

    const fileName = `boletin-${studentId}-${Date.now()}.pdf`;
    const filePath = await pdfService.generateReportCard({
      studentId,
      academyId: req.academy.id,
      fileName,
    });
    return res.download(filePath, `boletin-${studentId}.pdf`);
  } catch (error) {
    next(error);
  }
};
