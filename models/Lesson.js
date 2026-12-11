'use strict';

module.exports = (sequelize, DataTypes) => {
  const Lesson = sequelize.define(
    'Lesson',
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
      subjectId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Subjects', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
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
      content: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      resourceUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'URL del recurso multimedia o documento de la lección',
      },
      order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      paranoid: true,
      timestamps: true,
      indexes: [
        { fields: ['academyId'], name: 'idx_lesson_academy' },
        { fields: ['subjectId'], name: 'idx_lesson_subject' },
        { fields: ['teacherId'], name: 'idx_lesson_teacher' },
        { fields: ['subjectId', 'order'], name: 'idx_lesson_subject_order' },
      ],
    }
  );

  Lesson.associate = (models) => {
    Lesson.belongsTo(models.Academy, { foreignKey: 'academyId', as: 'academy' });
    Lesson.belongsTo(models.Subject, { foreignKey: 'subjectId', as: 'subject' });
    Lesson.belongsTo(models.User, { foreignKey: 'teacherId', as: 'teacher' });
    Lesson.hasMany(models.Exam, { foreignKey: 'lessonId', as: 'exams', onDelete: 'CASCADE' });
  };

  return Lesson;
};
