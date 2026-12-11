'use strict';

/**
 * Servidor Socket.io para chat 1 a 1 aislado por academia.
 * Cada usuario se une a una sala personalizada por su userId para recibir mensajes en tiempo real.
 * Las salas están acotadas por academiaId para evitar cruce de tenants.
 */

let connectedUsers = new Map(); // userId -> { socketId, academyId }

const emitOnlineUsers = (io, academyId) => {
  if (!academyId) return;
  const userIds = [];
  connectedUsers.forEach((info, uid) => {
    if (info.academyId === academyId) userIds.push(uid);
  });
  io.to(`academy:${academyId}`).emit('onlineUsers', userIds);
};

const initSocket = (io) => {
  io.use((socket, next) => {
    // Autenticación vía auth.token o query ?token=...
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    if (!token) {
      return next(new Error('Autenticación requerida para el chat.'));
    }
    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.academyId = decoded.academyId;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      return next(new Error('Token inválido.'));
    }
  });

  io.on('connection', (socket) => {
    connectedUsers.set(socket.userId, { socketId: socket.id, academyId: socket.academyId });

    // El usuario se une a su sala personal y a la sala de su academia
    socket.join(`user:${socket.userId}`);
    if (socket.academyId) {
      socket.join(`academy:${socket.academyId}`);
    }

    socket.emit('connected', { userId: socket.userId, academyId: socket.academyId });
    emitOnlineUsers(io, socket.academyId);

    socket.on('getOnlineUsers', () => {
      emitOnlineUsers(io, socket.academyId);
    });

    // Unirse a una conversación privada con otro user (sala conjunta)
    socket.on('joinConversation', ({ otherUserId }) => {
      const room = `chat:${[socket.userId, otherUserId].sort().join('_')}`;
      socket.join(room);
      socket.emit('joinedConversation', { room, otherUserId });
    });

    // Salir de una conversación
    socket.on('leaveConversation', ({ otherUserId }) => {
      const room = `chat:${[socket.userId, otherUserId].sort().join('_')}`;
      socket.leave(room);
    });

    // Enviar mensaje en tiempo real (el backend también lo guarda vía REST, aquí solo se difunde)
    socket.on('sendMessage', ({ to, content, academyId, messageId }) => {
      if (academyId && academyId !== socket.academyId) {
        return socket.emit('error', { message: 'No puedes enviar mensajes fuera de tu academia.' });
      }

      const payload = {
        id: messageId,
        senderId: socket.userId,
        receiverId: to,
        content,
        createdAt: new Date(),
        academyId: socket.academyId,
      };

      // Emitir al destinatario si está conectado y en su sala
      io.to(`user:${to}`).emit('receiveMessage', payload);
      // También al emisor para confirmación
      socket.emit('messageSent', payload);
    });

    // Indicar que se está escribiendo
    socket.on('typing', ({ to }) => {
      io.to(`user:${to}`).emit('userTyping', { from: socket.userId });
    });

    socket.on('stopTyping', ({ to }) => {
      io.to(`user:${to}`).emit('userStopTyping', { from: socket.userId });
    });

    // Marcar mensajes como leídos
    socket.on('markRead', ({ fromUserId }) => {
      io.to(`user:${fromUserId}`).emit('messagesRead', { by: socket.userId });
    });

    socket.on('disconnect', () => {
      const current = connectedUsers.get(socket.userId);
      if (current && current.socketId === socket.id) {
        connectedUsers.delete(socket.userId);
        emitOnlineUsers(io, socket.academyId);
      }
    });
  });

  return io;
};

const getConnectedUsers = () => connectedUsers;

module.exports = { initSocket, getConnectedUsers };
