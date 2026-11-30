const express = require('express');
const { query } = require('../db');
const { HttpError, validateProducto } = require('../helpers');

const router = express.Router();

router.get('/productos', async (req, res, next) => {
  try {
    const { q, categoria } = req.query;
    let sql = `SELECT p.*, c.nombre AS categoria_nombre
               FROM productos p JOIN categorias c ON c.id = p.categoria_id
               WHERE 1 = 1`;
    const params = [];

    if (q) {
      sql += ' AND (p.nombre LIKE ? OR p.marca LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }
    if (categoria) {
      sql += ' AND p.categoria_id = ?';
      params.push(categoria);
    }
    sql += ' ORDER BY p.activo DESC, p.id DESC';

    res.json({ ok: true, data: await query(sql, params) });
  } catch (error) {
    next(error);
  }
});

router.get('/productos/:id', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT p.*, c.nombre AS categoria_nombre FROM productos p
       JOIN categorias c ON c.id = p.categoria_id WHERE p.id = ?`,
      [req.params.id]
    );
    if (!rows.length) throw new HttpError(404, 'Perfume no encontrado.');
    res.json({ ok: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
});

router.post('/productos', async (req, res, next) => {
  try {
    const { errors, values } = validateProducto(req.body || {});
    if (Object.keys(errors).length) throw new HttpError(400, 'Revisá los datos del perfume.', errors);

    const categoria = await query('SELECT id FROM categorias WHERE id = ?', [values.categoria_id]);
    if (!categoria.length) throw new HttpError(400, 'La categoría elegida no existe.', { categoria_id: 'Elegí una categoría válida.' });

    const result = await query(
      `INSERT INTO productos (nombre, marca, descripcion, precio, stock, imagen, categoria_id, activo)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [values.nombre, values.marca, values.descripcion, values.precio, values.stock, values.imagen, values.categoria_id]
    );
    res.status(201).json({ ok: true, data: { id: result.insertId } });
  } catch (error) {
    next(error);
  }
});

router.put('/productos/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existe = await query('SELECT id FROM productos WHERE id = ?', [id]);
    if (!existe.length) throw new HttpError(404, 'Perfume no encontrado.');

    const { errors, values } = validateProducto(req.body || {});
    if (Object.keys(errors).length) throw new HttpError(400, 'Revisá los datos del perfume.', errors);

    const categoria = await query('SELECT id FROM categorias WHERE id = ?', [values.categoria_id]);
    if (!categoria.length) throw new HttpError(400, 'La categoría elegida no existe.', { categoria_id: 'Elegí una categoría válida.' });

    const activo = req.body.activo === false || req.body.activo === 0 || req.body.activo === '0' ? 0 : 1;
    await query(
      `UPDATE productos SET nombre = ?, marca = ?, descripcion = ?, precio = ?, stock = ?,
       imagen = ?, categoria_id = ?, activo = ? WHERE id = ?`,
      [values.nombre, values.marca, values.descripcion, values.precio, values.stock,
       values.imagen, values.categoria_id, activo, id]
    );
    res.json({ ok: true, data: { id } });
  } catch (error) {
    next(error);
  }
});

router.patch('/productos/:id/estado', async (req, res, next) => {
  try {
    const activo = req.body && req.body.activo ? 1 : 0;
    const result = await query('UPDATE productos SET activo = ? WHERE id = ?', [activo, req.params.id]);
    if (!result.affectedRows) throw new HttpError(404, 'Perfume no encontrado.');
    res.json({ ok: true, data: { id: Number(req.params.id), activo } });
  } catch (error) {
    next(error);
  }
});

router.delete('/productos/:id', async (req, res, next) => {
  try {
    const result = await query('UPDATE productos SET activo = 0 WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) throw new HttpError(404, 'Perfume no encontrado.');
    res.json({ ok: true, message: 'Perfume dado de baja.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
