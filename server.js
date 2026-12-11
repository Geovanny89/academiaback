require('dotenv').config();

const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const db = require('./models');
const { initSocket } = require('./sockets/chat');

const authRoutes = require('./routes/authRoutes');
const academyRoutes = require('./routes/academyRoutes');
const userRoutes = require('./routes/userRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const lessonRoutes = require('./routes/lessonRoutes');
const examRoutes = require('./routes/examRoutes');
const questionRoutes = require('./routes/questionRoutes');
const resultRoutes = require('./routes/resultRoutes');
const messageRoutes = require('./routes/messageRoutes');

const errorHandler = require('./middlewares/errorHandler');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.locals.io = io;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas estáticas (PDFs generados, etc.)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'academia-api', timestamp: new Date().toISOString() });
});

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/academies', academyRoutes);
app.use('/api/users', userRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/messages', messageRoutes);

// Middleware de errores centralizado
app.use(errorHandler);

// Inicializar sockets (chat 1 a 1 aislado por academia)
initSocket(io);

const PORT = process.env.PORT || 5000;

db.sequelize
  .authenticate()
  .then(() => {
    console.log('[DB] Conexión a PostgreSQL establecida.');
    return db.sequelize.sync({ alter: false });
  })
  .then(() => {
    console.log('[DB] Modelos sincronizados.');
    server.listen(PORT, () => {
      console.log(`[API] Servidor corriendo en puerto ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[DB] Error al conectar con PostgreSQL:', err);
    process.exit(1);
  });

module.exports = { app, server, io };
