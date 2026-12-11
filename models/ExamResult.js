'use strict';

module.exports = (sequelize, DataTypes) => {
  const ExamResult = sequelize.define(
    'ExamResult',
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
      examId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Exams', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      lessonId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'Lessons', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      studentId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      teacherId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'Profesor que calificó o supervisó el resultado',
      },
      totalScore: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0,
        comment: 'Nota obtenida (escala 0-100 lección, 0-500 simulacro)',
      },
      maxScore: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 100,
      },
      percentage: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0,
        comment: 'Porcentaje de aciertos 0-100',
      },
      passed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'true si porcentaje >= 60%',
      },
      answers: {
        type: DataTypes.JSONB,
        allowNull: true,
        defaultValue: {},
        comment: 'Respuestas del estudiante { questionId: "A|B|C|D" }',
      },
      correctAnswers: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      totalQuestions: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      gradedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      paranoid: true,
      timestamps: true,
      indexes: [
        { fields: ['academyId'], name: 'idx_result_academy' },
        { fields: ['examId'], name: 'idx_result_exam' },
        { fields: ['lessonId'], name: 'idx_result_lesson' },
        { fields: ['studentId'], name: 'idx_result_student' },
        { fields: ['teacherId'], name: 'idx_result_teacher' },
        { fields: ['passed'], name: 'idx_result_passed' },
        { fields: ['studentId', 'examId'], name: 'idx_result_student_exam', unique: true },
        { fields: ['createdAt'], name: 'idx_result_created_at' },
      ],
    }
  );

  ExamResult.associate = (models) => {
    ExamResult.belongsTo(models.Academy, { foreignKey: 'academyId', as: 'academy' });
    ExamResult.belongsTo(models.Exam, { foreignKey: 'examId', as: 'exam' });
    ExamResult.belongsTo(models.Lesson, { foreignKey: 'lessonId', as: 'lesson' });
    ExamResult.belongsTo(models.User, { foreignKey: 'studentId', as: 'student' });
    ExamResult.belongsTo(models.User, { foreignKey: 'teacherId', as: 'teacher' });
  };

  return ExamResult;
};
