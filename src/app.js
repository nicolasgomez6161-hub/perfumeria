const path = require('node:path');
const express = require('express');

const catalogos = require('./routes/catalogos');
const productos = require('./routes/productos');
const clientes = require('./routes/clientes');
const ventas = require('./routes/ventas');
const { HttpError } = require('./helpers');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api', catalogos);
app.use('/api', productos);
app.use('/api', clientes);
app.use('/api', ventas);

app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, message: 'Ruta no encontrada.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof HttpError) {
    return res.status(error.status).json({
      ok: false,
      message: error.message,
      ...(error.errors ? { errors: error.errors } : {}),
    });
  }

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ ok: false, message: 'Ya existe un registro con esos datos.' });
  }

  console.error('[ERROR]', error);
  return res.status(500).json({ ok: false, message: 'Ocurrió un error en el servidor.' });
});

module.exports = app;
