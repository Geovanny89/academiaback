'use strict';

module.exports = (sequelize, DataTypes) => {
  const Option = sequelize.define(
    'Option',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      questionId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Questions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      label: {
        type: DataTypes.ENUM('A', 'B', 'C', 'D'),
        allowNull: false,
        validate: { isIn: [['A', 'B', 'C', 'D']] },
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: true },
      },
      isCorrect: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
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
        { fields: ['questionId'], name: 'idx_option_question' },
        { fields: ['questionId', 'label'], name: 'idx_option_question_label' },
        { fields: ['isCorrect'], name: 'idx_option_is_correct' },
      ],
    }
  );

  Option.associate = (models) => {
    Option.belongsTo(models.Question, { foreignKey: 'questionId', as: 'question' });
  };

  return Option;
};
