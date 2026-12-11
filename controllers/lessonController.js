'use strict';

const { Lesson, Subject, User } = require('../models');

const teacherHasSubject = async (teacherId, subjectId) => {
  const teacher = await User.findByPk(teacherId, {
    include: [{ association: 'subjects', attributes: ['id'], through: { attributes: [] } }],
  });
  return !!teacher?.subjects?.some((s) => s.id === subjectId);
};

/**
 * Listar lecciones de una materia de la academia.
 */
exports.list = async (req, res, next) => {
  try {
    const { subjectId } = req.query;
    const where = { academyId: req.academy.id };
    if (subjectId) where.subjectId = subjectId;

    const lessons = await Lesson.findAll({
      where,
      include: [
        { association: 'subject', attributes: ['id', 'name', 'area'] },
        { association: 'teacher', attributes: ['id', 'name'] },
      ],
      order: [['order', 'ASC'], ['createdAt', 'ASC']],
    });

    return res.json({ success: true, lessons });
  } catch (error) {
    next(error);
  }
};

/**
 * Crear lección (admin/superadmin o profesor con permiso create_lessons y materia asignada).
 */
exports.create = async (req, res, next) => {
  try {
    const { subjectId, title, content, resourceUrl, order, teacherId } = req.body;

    if (!subjectId || !title) {
      return res.status(400).json({ success: false, message: 'subjectId y title son obligatorios.' });
    }

    // Verificar que la materia pertenezca a la academia
    const subject = await Subject.findOne({ where: { id: subjectId, academyId: req.academy.id } });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Materia no encontrada en esta academia.' });
    }

    if (req.user.role === 'teacher') {
      const assigned = await teacherHasSubject(req.user.id, subjectId);
      if (!assigned) {
        return res.status(403).json({
          success: false,
          message: 'No tienes asignada esta materia. Solicita al administrador que te habilite para dictarla.',
        });
      }
    }

    const lesson = await Lesson.create({
      academyId: req.academy.id,
      subjectId,
      teacherId: req.user.role === 'teacher' ? req.user.id : teacherId || req.user.id,
      title,
      content,
      resourceUrl,
      order: order || 0,
    });

    return res.status(201).json({ success: true, message: 'Lección creada.', lesson });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener lección por ID con sus exámenes y preguntas.
 */
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const lesson = await Lesson.findOne({
      where: { id, academyId: req.academy.id },
      include: [
        { association: 'subject', attributes: ['id', 'name', 'area'] },
        {
          association: 'exams',
          include: [{ association: 'questions', include: [{ association: 'options' }] }],
        },
      ],
    });
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
    }
    return res.json({ success: true, lesson });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar lección.
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const lesson = await Lesson.findOne({ where: { id, academyId: req.academy.id } });
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
    }

    const { title, content, resourceUrl, order, subjectId } = req.body;

    if (req.user.role === 'teacher') {
      if (lesson.teacherId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Solo puedes editar tu propio material.' });
      }
      const targetSubjectId = subjectId || lesson.subjectId;
      const assigned = await teacherHasSubject(req.user.id, targetSubjectId);
      if (!assigned) {
        return res.status(403).json({ success: false, message: 'No tienes asignada esta materia.' });
      }
    }

    const updateData = {};
    if (title) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (resourceUrl !== undefined) updateData.resourceUrl = resourceUrl;
    if (order !== undefined) updateData.order = order;
    if (subjectId) updateData.subjectId = subjectId;

    await lesson.update(updateData);

    return res.json({ success: true, message: 'Lección actualizada.', lesson });
  } catch (error) {
    next(error);
  }
};

/**
 * Borrado lógico de lección.
 */
exports.delete = async (req, res, next) => {
  try {
    const { id } = req.params;
    const lesson = await Lesson.findOne({ where: { id, academyId: req.academy.id } });
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
    }

    if (req.user.role === 'teacher' && lesson.teacherId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Solo puedes eliminar tu propio material.' });
    }

    await lesson.destroy();

    return res.json({ success: true, message: 'Lección eliminada (borrado lógico).' });
  } catch (error) {
    next(error);
  }
};
