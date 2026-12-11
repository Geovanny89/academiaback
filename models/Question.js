'use strict';

module.exports = (sequelize, DataTypes) => {
  const Question = sequelize.define(
    'Question',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      examId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Exams', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      statement: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: true },
        comment: 'Enunciado de la pregunta tipo ICFES',
      },
      contextImageUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Imagen/contexto asociada a la pregunta (opcional)',
      },
      correctOption: {
        type: DataTypes.ENUM('A', 'B', 'C', 'D'),
        allowNull: false,
        validate: { isIn: [['A', 'B', 'C', 'D']] },
      },
      score: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 1,
        comment: 'Puntaje de la pregunta',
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
        { fields: ['examId'], name: 'idx_question_exam' },
        { fields: ['examId', 'order'], name: 'idx_question_exam_order' },
        { fields: ['correctOption'], name: 'idx_question_correct_option' },
      ],
    }
  );

  Question.associate = (models) => {
    Question.belongsTo(models.Exam, { foreignKey: 'examId', as: 'exam' });
    Question.hasMany(models.Option, { foreignKey: 'questionId', as: 'options', onDelete: 'CASCADE' });
  };

  return Question;
};
