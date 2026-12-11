'use strict';

module.exports = (sequelize, DataTypes) => {
  const Exam = sequelize.define(
    'Exam',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      academyId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Academies', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      lessonId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'Lessons', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Null si es un simulacro general no asociado a una lección',
      },
      teacherId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: { notEmpty: true },
      },
      type: {
        type: DataTypes.ENUM('lesson_exam', 'mock_exam'),
        allowNull: false,
        defaultValue: 'lesson_exam',
        comment: 'lesson_exam = prueba de lección, mock_exam = simulacro general',
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      maxScore: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 100,
        comment: 'Puntaje máximo (100 por lección, 500 simulacro)',
      },
      isPublished: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      qrCodeUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'URL del QR generado para la hoja de respuestas',
      },
    },
    {
      paranoid: true,
      timestamps: true,
      indexes: [
        { fields: ['academyId'], name: 'idx_exam_academy' },
        { fields: ['lessonId'], name: 'idx_exam_lesson' },
        { fields: ['teacherId'], name: 'idx_exam_teacher' },
        { fields: ['type'], name: 'idx_exam_type' },
        { fields: ['isPublished'], name: 'idx_exam_published' },
      ],
    }
  );

  Exam.associate = (models) => {
    Exam.belongsTo(models.Academy, { foreignKey: 'academyId', as: 'academy' });
    Exam.belongsTo(models.Lesson, { foreignKey: 'lessonId', as: 'lesson' });
    Exam.belongsTo(models.User, { foreignKey: 'teacherId', as: 'teacher' });
    Exam.hasMany(models.Question, { foreignKey: 'examId', as: 'questions', onDelete: 'CASCADE' });
    Exam.hasMany(models.ExamResult, { foreignKey: 'examId', as: 'results', onDelete: 'CASCADE' });
  };

  return Exam;
};
