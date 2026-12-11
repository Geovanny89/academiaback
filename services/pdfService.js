'use strict';

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { Academy, User, ExamResult, Exam, Lesson } = require('../models');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Genera un boletín de notas en PDF para un estudiante.
 * Incluye logo de academia, foto del estudiante, desglose de notas y firma digital del profesor.
 */
exports.generateReportCard = async ({ studentId, academyId, fileName }) => {
  const academy = await Academy.findByPk(academyId);
  const student = await User.findByPk(studentId);
  const results = await ExamResult.findAll({
    where: { academyId, studentId },
    include: [
      { association: 'exam', attributes: ['id', 'title', 'type', 'maxScore'] },
      { association: 'teacher', attributes: ['id', 'name', 'signatureUrl'] },
    ],
    order: [['createdAt', 'DESC']],
  });

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const filePath = path.join(UPLOAD_DIR, fileName);
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);

  // Encabezado con logo de la academia
  doc.fontSize(20).fillColor('#1a237e').text('BOLETÍN DE NOTAS', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).fillColor('#444');
  if (academy && academy.logoUrl) {
    try {
      doc.image(academy.logoUrl, 50, 60, { width: 80 });
    } catch (e) {
      // logo no disponible, continuar
    }
  }
  doc.text(`Academia: ${academy ? academy.name : '-'}`, { align: 'right' });
  doc.moveDown();

  // Datos del estudiante
  doc.fontSize(14).fillColor('#1a237e').text('Estudiante:', { continued: true });
  doc.fontSize(12).fillColor('#000').text(` ${student ? student.name : '-'}`);
  doc.text(`Documento: ${student ? student.documentId : '-'}`);
  doc.text(`Correo: ${student ? student.email : '-'}`);
  if (student && student.photoUrl) {
    try {
      doc.image(student.photoUrl, 400, 130, { width: 60, height: 60 });
    } catch (e) { /* foto no disponible */ }
  }
  doc.moveDown();

  // Tabla de resultados
  const startY = doc.y;
  const tableTop = doc.y;
  const colX = [50, 200, 320, 400, 480];

  doc.fontSize(10).fillColor('#fff').font('Helvetica-Bold');
  doc.text('Examen / Prueba', colX[0], tableTop);
  doc.text('Tipo', colX[1], tableTop);
  doc.text('Nota', colX[2], tableTop);
  doc.text('Máx.', colX[3], tableTop);
  doc.text('Estado', colX[4], tableTop);
  doc.moveDown();

  let cursorY = tableTop + 20;
  doc.font('Helvetica').fillColor('#000');
  results.forEach((r) => {
    const passedColor = r.passed ? '#2e7d32' : '#c62828';
    doc.text(r.exam.title, colX[0], cursorY);
    doc.text(r.exam.type, colX[1], cursorY);
    doc.text(`${r.totalScore}`, colX[2], cursorY);
    doc.text(`${r.maxScore}`, colX[3], cursorY);
    doc.fontSize(9).fillColor(passedColor).text(r.passed ? 'Aprobado' : 'Reprobado', colX[4], cursorY);
    doc.fontSize(10).fillColor('#000');
    cursorY += 20;
  });

  doc.moveTo(50, cursorY).lineTo(550, cursorY).stroke();
  doc.moveDown();

  // Promedio general
  const avg =
    results.length > 0
      ? results.reduce((sum, r) => sum + parseFloat(r.totalScore), 0) / results.length
      : 0;
  doc.fontSize(12).fillColor('#1a237e').text(`Promedio general: ${avg.toFixed(2)} / 100`);
  doc.moveDown();

  // Firma del profesor titular
  const teacher = results.length > 0 ? results[0].teacher : null;
  if (teacher) {
    doc.fontSize(12).fillColor('#444').text('Profesor titular:', { continued: true });
    doc.fontSize(12).fillColor('#000').text(` ${teacher.name}`);
    if (teacher.signatureUrl) {
      try {
        doc.image(teacher.signatureUrl, 50, cursorY + 40, { width: 120 });
      } catch (e) {
        doc.text('Firma no disponible.');
      }
    } else {
      doc.text('Firma no registrada.');
    }
  }

  doc.end();

  return new Promise((resolve, reject) => {
    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
  });
};

/**
 * Genera hoja de respuestas imprimible con burbujas A/B/C/D y QR.
 * Se usaría para imprimir la hoja física que el estudiante llena.
 */
exports.generateAnswerSheet = async ({ examId, studentId, academyId, fileName }) => {
  const exam = await Exam.findByPk(examId);
  const student = await User.findByPk(studentId);
  const academy = await Academy.findByPk(academyId);
  const questions = await require('../models').Question.findAll({
    where: { examId },
    order: [['order', 'ASC']],
    include: [{ association: 'options' }],
  });

  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  const filePath = path.join(UPLOAD_DIR, fileName);
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);

  doc.fontSize(18).fillColor('#1a237e').text('HOJA DE RESPUESTAS', { align: 'center' });
  doc.fontSize(12).fillColor('#444').text(`${academy ? academy.name : 'Academia'} - ${exam ? exam.title : 'Prueba'}`, { align: 'center' });
  doc.moveDown();

  doc.fontSize(12).fillColor('#000');
  doc.text(`Estudiante: ${student ? student.name : '-'}`);
  doc.text(`Documento: ${student ? student.documentId : '-'}`);
  doc.moveDown();

  // QR único por estudiante + examen
  const QRCode = require('qrcode');
  const qrPayload = JSON.stringify({
    examId,
    lessonId: exam ? exam.lessonId : null,
    studentId,
    academyId,
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 200, margin: 2 });

  doc.image(qrDataUrl, 400, doc.y, { width: 80 });
  doc.fontSize(9).fillColor('#666').text('Escanea este QR para capturar respuestas', 400, doc.y + 85, { align: 'center', width: 100 });
  doc.moveDown();

  // Burbujas por pregunta
  questions.forEach((q, idx) => {
    const y = doc.y;
    doc.fontSize(11).fillColor('#1a237e').font('Helvetica-Bold').text(`${idx + 1}. ${q.statement}`, { continued: false });
    doc.moveDown(0.5);
    ['A', 'B', 'C', 'D'].forEach((label) => {
      doc.fontSize(10).fillColor('#000').text(`${label})  ○`, { continued: true });
    });
    doc.moveDown(1.2);
  });

  doc.fontSize(10).fillColor('#666').text('Instrucciones: Marca con una X la burbuja de la respuesta correcta.', { align: 'center' });

  doc.end();

  return new Promise((resolve, reject) => {
    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
  });
};
