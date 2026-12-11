'use strict';

module.exports = (sequelize, DataTypes) => {
  const Academy = sequelize.define(
    'Academy',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: true },
      },
      slug: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        validate: {
          notEmpty: true,
          isSlug(value) {
            if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
              throw new Error('El slug debe contener solo minúsculas, números y guiones.');
            }
          },
        },
      },
      logoUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('active', 'suspended'),
        allowNull: false,
        defaultValue: 'active',
      },
    },
    {
      paranoid: true,
      timestamps: true,
      indexes: [
        { fields: ['slug'], name: 'idx_academy_slug', unique: true },
        { fields: ['status'], name: 'idx_academy_status' },
      ],
    }
  );

  Academy.associate = (models) => {
    Academy.hasMany(models.User, { foreignKey: 'academyId', as: 'users', onDelete: 'CASCADE' });
    Academy.hasMany(models.Subject, { foreignKey: 'academyId', as: 'subjects', onDelete: 'CASCADE' });
    Academy.hasMany(models.Lesson, { foreignKey: 'academyId', as: 'lessons', onDelete: 'CASCADE' });
    Academy.hasMany(models.Exam, { foreignKey: 'academyId', as: 'exams', onDelete: 'CASCADE' });
    Academy.hasMany(models.ExamResult, { foreignKey: 'academyId', as: 'results', onDelete: 'CASCADE' });
    Academy.hasMany(models.Message, { foreignKey: 'academyId', as: 'messages', onDelete: 'CASCADE' });
  };

  return Academy;
};
