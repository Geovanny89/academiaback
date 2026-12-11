'use strict';

const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      academyId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'Academies', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: true },
      },
      documentId: {
        type: DataTypes.STRING(30),
        allowNull: false,
        validate: { notEmpty: true },
      },
      email: {
        type: DataTypes.STRING(200),
        allowNull: false,
        unique: true,
        validate: { isEmail: true, notEmpty: true },
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: { notEmpty: true },
      },
      role: {
        type: DataTypes.ENUM('superadmin', 'admin', 'teacher', 'student'),
        allowNull: false,
        defaultValue: 'student',
      },
      photoUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      signatureUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Firma digital PNG del profesor titular',
      },
      permissions: {
        type: DataTypes.JSONB,
        allowNull: true,
        defaultValue: {},
        comment: 'Permisos granulares del profesor asignados por el admin',
      },
      status: {
        type: DataTypes.ENUM('active', 'blocked'),
        allowNull: false,
        defaultValue: 'active',
      },
    },
    {
      paranoid: true,
      timestamps: true,
      indexes: [
        { fields: ['academyId'], name: 'idx_user_academy' },
        { fields: ['email'], name: 'idx_user_email', unique: true },
        { fields: ['role'], name: 'idx_user_role' },
        { fields: ['status'], name: 'idx_user_status' },
        { fields: ['documentId'], name: 'idx_user_document' },
      ],
    }
  );

  User.beforeCreate(async (user) => {
    if (user.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(user.password, salt);
    }
  });

  User.beforeUpdate(async (user) => {
    if (user.changed('password') && user.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(user.password, salt);
    }
  });

  User.beforeBulkUpdate((user) => {
    if (user.password) {
      return bcrypt.genSalt(10).then((salt) => {
        user.attributes.password = bcrypt.hashSync(user.password, salt);
      });
    }
  });

  User.prototype.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  };

  User.associate = (models) => {
    User.belongsTo(models.Academy, { foreignKey: 'academyId', as: 'academy' });
    User.hasMany(models.Lesson, { foreignKey: 'teacherId', as: 'lessons', onDelete: 'SET NULL' });
    User.hasMany(models.Exam, { foreignKey: 'teacherId', as: 'exams', onDelete: 'SET NULL' });
    User.hasMany(models.ExamResult, { foreignKey: 'studentId', as: 'studentResults', onDelete: 'SET NULL' });
    User.hasMany(models.ExamResult, { foreignKey: 'teacherId', as: 'teacherResults', onDelete: 'SET NULL' });
    User.hasMany(models.Message, { foreignKey: 'senderId', as: 'sentMessages', onDelete: 'CASCADE' });
    User.hasMany(models.Message, { foreignKey: 'receiverId', as: 'receivedMessages', onDelete: 'CASCADE' });
    User.belongsToMany(models.Subject, {
      through: 'TeacherSubject',
      foreignKey: 'teacherId',
      otherKey: 'subjectId',
      as: 'subjects',
    });
  };

  return User;
};
