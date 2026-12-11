'use strict';

const { Subject, User } = require('../models');

/**
 * Listar materias de la academia (con borrado lógico aplicado por Sequelize).
 */
exports.list = async (req, res, next) => {
  try {
    const subjects = await Subject.findAll({
      where: { academyId: req.academy.id },
      attributes: ['id', 'name', 'area', 'code', 'description', 'createdAt'],
      include: [
        { association: 'teachers', attributes: ['id', 'name'], through: { attributes: [] } },
        { association: 'lessons', attributes: ['id'] },
      ],
      order: [['area', 'ASC'], ['name', 'ASC']],
    });
    return res.json({ success: true, subjects });
  } catch (error) {
    next(error);
  }
};

/**
 * Crear materia (solo admin o profesor con permiso manage_subjects).
 */
exports.create = async (req, res, next) => {
  try {
    const { name, area, code, description } = req.body;
    if (!name || !area) {
      return res.status(400).json({ success: false, message: 'name y area son obligatorios.' });
    }

    const subject = await Subject.create({
      academyId: req.academy.id,
      name,
      area,
      code,
      description,
    });

    return res.status(201).json({ success: true, message: 'Materia creada.', subject });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener materia por ID.
 */
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subject = await Subject.findOne({ where: { id, academyId: req.academy.id } });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Materia no encontrada.' });
    }
    return res.json({ success: true, subject });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualizar materia.
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subject = await Subject.findOne({ where: { id, academyId: req.academy.id } });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Materia no encontrada.' });
    }

    const { name, area, code, description } = req.body;
    await subject.update({ name, area, code, description });

    return res.json({ success: true, message: 'Materia actualizada.', subject });
  } catch (error) {
    next(error);
  }
};

/**
 * Borrado lógico de materia.
 */
exports.delete = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subject = await Subject.findOne({ where: { id, academyId: req.academy.id } });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Materia no encontrada.' });
    }

    await subject.destroy(); // paranoid -> deletedAt

    return res.json({ success: true, message: 'Materia eliminada (borrado lógico).' });
  } catch (error) {
    next(error);
  }
};

/**
 * Precargar las 5 áreas ICFES Saber 11 (endpoint de utilidad para frontend).
 */
exports.icfesAreas = async (_req, res) => {
  const areas = [
    { key: 'lectura_critica', name: 'Lectura Crítica', code: 'LCR' },
    { key: 'matematicas', name: 'Matemáticas', code: 'MAT' },
    { key: 'sociales_ciudadanas', name: 'Sociales y Ciudadanas', code: 'SOC' },
    { key: 'ciencias_naturales', name: 'Ciencias Naturales', code: 'CIE' },
    { key: 'ingles', name: 'Inglés', code: 'ING' },
  ];
  return res.json({ success: true, areas });
};

/**
 * Asignar un profesor a una materia (solo superadmin/admin).
 */
exports.assignTeacher = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { teacherId } = req.body;

    if (!teacherId) {
      return res.status(400).json({ success: false, message: 'teacherId es obligatorio.' });
    }

    const subject = await Subject.findOne({ where: { id, academyId: req.academy.id } });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Materia no encontrada.' });
    }

    const teacher = await User.findOne({ where: { id: teacherId, academyId: req.academy.id, role: 'teacher' } });
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Profesor no encontrado en esta academia.' });
    }

    await subject.addTeachers(teacher);

    return res.json({ success: true, message: 'Profesor asignado a la materia.', subject, teacher });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtener profesores asignados a una materia.
 */
exports.getTeachers = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subject = await Subject.findOne({
      where: { id, academyId: req.academy.id },
      include: [{ association: 'teachers', attributes: ['id', 'name', 'email', 'status'] }],
    });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Materia no encontrada.' });
    }
    return res.json({ success: true, teachers: subject.teachers || [] });
  } catch (error) {
    next(error);
  }
};
