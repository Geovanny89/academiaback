'use strict';

const { Question, Option } = require('../models');

/**
 * Agregar pregunta (con opciones A/B/C/D) a un examen.
 */
exports.create = async (req, res, next) => {
  try {
    const { examId, statement, contextImageUrl, correctOption, score, order, options } = req.body;

    if (!examId || !statement || !correctOption) {
      return res.status(400).json({ success: false, message: 'examId, statement y correctOption son obligatorios.' });
    }

    // Validar que el examen pertenezca a la academia
    const { Exam } = require('../models');
    const exam = await Exam.findOne({ where: { id: examId } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
    }

    const question = await Question.create({
      examId,
      statement,
      contextImageUrl,
      correctOption,
      score: score || 1,
      order: order || 0,
    });

    // Crear opciones por defecto si no se envían
    const optionList = options || [
      { label: 'A', text: 'Opción A', isCorrect: correctOption === 'A' },
      { label: 'B', text: 'Opción B', isCorrect: correctOption === 'B' },
      { label: 'C', text: 'Opción C', isCorrect: correctOption === 'C' },
      { label: 'D', text: 'Opción D', isCorrect: correctOption === 'D' },
    ];

    for (let i = 0; i < optionList.length; i++) {
      await Option.create({
        questionId: question.id,
        label: optionList[i].label,
        text: optionList[i].text,
        isCorrect: optionList[i].isCorrect === true || optionList[i].label === correctOption,
        order: optionList[i].order !== undefined ? optionList[i].order : i,
      });
    }

    const created = await Question.findByPk(question.id, { include: [{ association: 'options' }] });
    return res.status(201).json({ success: true, message: 'Pregunta creada.', question: created });
  } catch (error) {
    next(error);
  }
};

/**
 * Listar preguntas de un examen.
 */
exports.list = async (req, res, next) => {
  try {
    const { examId } = req.query;
    if (!examId) {
      return res.status(400).json({ success: false, message: 'examId es requerido.' });
    }

    const questions = await Question.findAll({
      where: { examId },
      include: [{ association: 'options' }],
      order: [['order', 'ASC']],
    });

    return res.json({ success: true, questions });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar pregunta.
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const question = await Question.findByPk(id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Pregunta no encontrada.' });
    }

    const { statement, contextImageUrl, correctOption, score, order } = req.body;
    const updateData = {};
    if (statement) updateData.statement = statement;
    if (contextImageUrl !== undefined) updateData.contextImageUrl = contextImageUrl;
    if (correctOption) updateData.correctOption = correctOption;
    if (score) updateData.score = score;
    if (order !== undefined) updateData.order = order;

    await question.update(updateData);

    return res.json({ success: true, message: 'Pregunta actualizada.', question });
  } catch (error) {
    next(error);
  }
};

/**
 * Borrado lógico de pregunta.
 */
exports.delete = async (req, res, next) => {
  try {
    const { id } = req.params;
    const question = await Question.findByPk(id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Pregunta no encontrada.' });
    }

    await question.destroy();

    return res.json({ success: true, message: 'Pregunta eliminada (borrado lógico).' });
  } catch (error) {
    next(error);
  }
};
