'use strict';

module.exports = (sequelize, DataTypes) => {
  const Subject = sequelize.define(
    'Subject',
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
      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: true },
      },
      area: {
        type: DataTypes.ENUM(
          'lectura_critica',
          'matematicas',
          'sociales_ciudadanas',
          'ciencias_naturales',
          'ingles'
        ),
        allowNull: false,
        comment: 'Área ICFES Saber 11',
      },
      code: {
        type: DataTypes.STRING(20),
        allowNull: true,
        comment: 'Código del área ICFES (ej: LCR, MAT, SOC, CIE, ING)',
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      paranoid: true,
      timestamps: true,
      indexes: [
        { fields: ['academyId'], name: 'idx_subject_academy' },
        { fields: ['area'], name: 'idx_subject_area' },
        { fields: ['academyId', 'area'], name: 'idx_subject_academy_area' },
      ],
    }
  );

  Subject.associate = (models) => {
    Subject.belongsTo(models.Academy, { foreignKey: 'academyId', as: 'academy' });
    Subject.hasMany(models.Lesson, { foreignKey: 'subjectId', as: 'lessons', onDelete: 'CASCADE' });
    Subject.belongsToMany(models.User, {
      through: 'TeacherSubject',
      foreignKey: 'subjectId',
      otherKey: 'teacherId',
      as: 'teachers',
    });
  };

  return Subject;
};
