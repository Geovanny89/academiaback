'use strict';

const { Message, User } = require('../models');

/**
 * Enviar un mensaje privado (1 a 1) dentro de una academia.
 * Solo entre profesor↔profesor y profesor↔alumno de la misma academia.
 */
exports.create = async (req, res, next) => {
  try {
    const { receiverId, content } = req.body;
    const senderId = req.user.id;

    if (!receiverId || !content) {
      return res.status(400).json({ success: false, message: 'receiverId y content son obligatorios.' });
    }

    const receiver = await User.findByPk(receiverId);
    if (!receiver) {
      return res.status(404).json({ success: false, message: 'Receptor no encontrado.' });
    }

    // Validar misma academia y roles permitidos (teacher <-> teacher, teacher <-> student)
    if (req.user.role !== 'superadmin' && receiver.academyId !== req.academy.id) {
      return res.status(403).json({ success: false, message: 'No puedes enviar mensajes a esta persona.' });
    }

    const allowedRoles = ['teacher', 'student', 'admin'];
    if (!allowedRoles.includes(req.user.role) || !allowedRoles.includes(receiver.role)) {
      return res.status(403).json({ success: false, message: 'Solo profesores y estudiantes pueden usar el chat.' });
    }

    const message = await Message.create({
      academyId: req.academy.id,
      senderId,
      receiverId,
      content,
      isRead: false,
    });

    const created = await Message.findByPk(message.id, {
      include: [
        { association: 'sender', attributes: ['id', 'name', 'role', 'photoUrl'] },
        { association: 'receiver', attributes: ['id', 'name', 'role', 'photoUrl'] },
      ],
    });

    // Emitir por Socket.io al receptor y al emisor en sus salas personales
    const io = req.app.locals.io;
    if (io) {
      io.to(`user:${receiverId}`).emit('receiveMessage', created);
      io.to(`user:${senderId}`).emit('receiveMessage', created);
    }

    return res.status(201).json({ success: true, message: created });
  } catch (error) {
    next(error);
  }
};

/**
 * Listar conversación entre dos usuarios de la misma academia.
 */
exports.conversation = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const otherUser = await User.findByPk(userId);
    if (!otherUser) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    if (req.user.role !== 'superadmin' && otherUser.academyId !== req.academy.id) {
      return res.status(403).json({ success: false, message: 'No tienes acceso a esta conversación.' });
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: messages } = await Message.findAndCountAll({
      where: {
        academyId: req.academy.id,
        [require('sequelize').Op.or]: [
          { senderId: req.user.id, receiverId: userId },
          { senderId: userId, receiverId: req.user.id },
        ],
      },
      include: [
        { association: 'sender', attributes: ['id', 'name', 'role', 'photoUrl'] },
        { association: 'receiver', attributes: ['id', 'name', 'role', 'photoUrl'] },
      ],
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'ASC']],
    });

    // Marcar como leídos los mensajes recibidos del otro usuario
    await Message.update(
      { isRead: true },
      { where: { senderId: userId, receiverId: req.user.id, isRead: false } }
    );

    return res.json({ success: true, messages, total: count, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    next(error);
  }
};

/**
 * Listar contactos con quienes el usuario ha chateado (últimos mensajes).
 */
exports.contacts = async (req, res, next) => {
  try {
    const messages = await Message.findAll({
      where: {
        academyId: req.academy.id,
        [require('sequelize').Op.or]: [
          { senderId: req.user.id },
          { receiverId: req.user.id },
        ],
      },
      order: [['createdAt', 'DESC']],
    });

    const contactMap = {};
    messages.forEach((m) => {
      const otherId = m.senderId === req.user.id ? m.receiverId : m.senderId;
      if (!contactMap[otherId] || m.createdAt > contactMap[otherId].lastMessage.createdAt) {
        contactMap[otherId] = { userId: otherId, lastMessage: m };
      }
    });

    const contacts = await Promise.all(
      Object.values(contactMap).map(async (c) => {
        const user = await User.findByPk(c.userId, {
          attributes: ['id', 'name', 'role', 'photoUrl', 'status'],
        });
        const unread = await Message.count({
          where: { academyId: req.academy.id, senderId: c.userId, receiverId: req.user.id, isRead: false },
        });
        return { ...c.lastMessage.toJSON(), contact: user, unread };
      })
    );

    contacts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.json({ success: true, contacts });
  } catch (error) {
    next(error);
  }
};
