'use strict';

module.exports = (sequelize, DataTypes) => {
  const Message = sequelize.define(
    'Message',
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
      senderId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      receiverId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      content: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: true },
      },
      isRead: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      paranoid: true,
      timestamps: true,
      indexes: [
        { fields: ['academyId'], name: 'idx_message_academy' },
        { fields: ['senderId'], name: 'idx_message_sender' },
        { fields: ['receiverId'], name: 'idx_message_receiver' },
        { fields: ['isRead'], name: 'idx_message_read' },
        { fields: ['academyId', 'senderId', 'receiverId'], name: 'idx_message_conversation' },
        { fields: ['createdAt'], name: 'idx_message_created_at' },
      ],
    }
  );

  Message.associate = (models) => {
    Message.belongsTo(models.Academy, { foreignKey: 'academyId', as: 'academy' });
    Message.belongsTo(models.User, { foreignKey: 'senderId', as: 'sender' });
    Message.belongsTo(models.User, { foreignKey: 'receiverId', as: 'receiver' });
  };

  return Message;
};
