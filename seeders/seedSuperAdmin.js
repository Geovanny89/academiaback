'use strict';

require('dotenv').config();
const { sequelize } = require('../config/db');
const { Academy, User } = require('../models');

const run = async () => {
  try {
    await sequelize.authenticate();
    console.log('[SEED] Conexión a PostgreSQL establecida.');

    // 1. Crear academia por defecto si no existe
    let academy = await Academy.findOne({ where: { slug: 'academia-preicfes' } });
    if (!academy) {
      academy = await Academy.create({
        name: 'Academia PreICFES',
        slug: 'academia-preicfes',
        status: 'active',
      });
      console.log('[SEED] Academia creada: academia-preicfes');
    }

    const email = 'admin@academia.edu.co';
    const existing = await User.findOne({ where: { email } });

    if (existing) {
      console.log(`[SEED] El usuario ${email} ya existe.`);
      process.exit(0);
      return;
    }

    await User.create({
      name: 'Super Administrador',
      documentId: '00000000',
      email,
      password: '12345678',
      role: 'superadmin',
      academyId: academy.id,
      status: 'active',
    });

    console.log('[SEED] Usuario superadmin creado:');
    console.log('   Email: admin@academia.edu.co');
    console.log('   Password: 12345678');
    process.exit(0);
  } catch (error) {
    console.error('[SEED] Error:', error.message);
    process.exit(1);
  }
};

run();
