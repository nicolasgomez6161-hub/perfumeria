const express = require('express');
const { query } = require('../db');
const { HttpError, validateCliente } = require('../helpers');

const router = express.Router();

router.get('/clientes', async (req, res, next) => {
  try {
    const q = req.query.q;
    let sql = 'SELECT * FROM clientes WHERE 1 = 1';
    const params = [];
    if (q) {
      sql += ' AND (nombre LIKE ? OR apellido LIKE ? OR telefono LIKE ?)';
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    sql += ' ORDER BY apellido, nombre';
    res.json({ ok: true, data: await query(sql, params) });
  } catch (error) {
    next(error);
  }
});

router.get('/clientes/:id', async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM clientes WHERE id = ?', [req.params.id]);
    if (!rows.length) throw new HttpError(404, 'Cliente no encontrado.');
    res.json({ ok: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
});

router.post('/clientes', async (req, res, next) => {
  try {
    const { errors, values } = validateCliente(req.body || {});
    if (Object.keys(errors).length) throw new HttpError(400, 'Revisá los datos del cliente.', errors);

    const result = await query(
      `INSERT INTO clientes (nombre, apellido, telefono, email, direccion)
       VALUES (?, ?, ?, ?, ?)`,
      [values.nombre, values.apellido, values.telefono, values.email, values.direccion]
    );
    res.status(201).json({ ok: true, data: { id: result.insertId } });
  } catch (error) {
    next(error);
  }
});

router.put('/clientes/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existe = await query('SELECT id FROM clientes WHERE id = ?', [id]);
    if (!existe.length) throw new HttpError(404, 'Cliente no encontrado.');

    const { errors, values } = validateCliente(req.body || {});
    if (Object.keys(errors).length) throw new HttpError(400, 'Revisá los datos del cliente.', errors);

    await query(
      `UPDATE clientes SET nombre = ?, apellido = ?, telefono = ?, email = ?, direccion = ?
       WHERE id = ?`,
      [values.nombre, values.apellido, values.telefono, values.email, values.direccion, id]
    );
    res.json({ ok: true, data: { id } });
  } catch (error) {
    next(error);
  }
});

router.delete('/clientes/:id', async (req, res, next) => {
  try {
    const ventas = await query('SELECT COUNT(*) AS total FROM ventas WHERE cliente_id = ?', [req.params.id]);
    if (ventas[0].total > 0) {
      throw new HttpError(409, 'No se puede eliminar: el cliente tiene ventas asociadas.');
    }
    const result = await query('DELETE FROM clientes WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) throw new HttpError(404, 'Cliente no encontrado.');
    res.json({ ok: true, message: 'Cliente eliminado.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
