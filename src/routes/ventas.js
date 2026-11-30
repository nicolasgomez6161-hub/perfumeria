const express = require('express');
const { query, getConnection } = require('../db');
const { HttpError, clean, toDate, validateItems } = require('../helpers');

const router = express.Router();

async function validarProductos(conn, items) {
  const ids = items.map((item) => item.producto_id);
  const productos = await conn.query(
    `SELECT id, nombre, precio, stock FROM productos
     WHERE id IN (?) AND activo = 1 FOR UPDATE`,
    [ids]
  );

  const porId = new Map(productos[0].map((producto) => [producto.id, producto]));
  const errors = [];

  for (const item of items) {
    const producto = porId.get(item.producto_id);
    if (!producto) {
      errors.push(`El perfume con id ${item.producto_id} no está disponible.`);
    } else if (producto.stock < item.cantidad) {
      errors.push(`No hay stock suficiente de ${producto.nombre}. Disponible: ${producto.stock}.`);
    }
  }

  if (errors.length) throw new HttpError(400, 'No se pudo guardar la venta.', errors);

  return items.map((item) => {
    const producto = porId.get(item.producto_id);
    return {
      producto_id: item.producto_id,
      cantidad: item.cantidad,
      precio_unitario: Number(producto.precio),
      subtotal: Number(producto.precio) * item.cantidad,
    };
  });
}

router.get('/ventas', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT v.id, v.fecha, v.total, v.observaciones, c.nombre AS cliente_nombre,
              c.apellido AS cliente_apellido, COUNT(dv.id) AS items
       FROM ventas v
       JOIN clientes c ON c.id = v.cliente_id
       LEFT JOIN detalle_ventas dv ON dv.venta_id = v.id
       GROUP BY v.id, v.fecha, v.total, v.observaciones, c.nombre, c.apellido
       ORDER BY v.fecha DESC, v.id DESC`
    );
    res.json({ ok: true, data: rows });
  } catch (error) {
    next(error);
  }
});

router.get('/ventas/:id', async (req, res, next) => {
  try {
    const ventas = await query(
      `SELECT v.*, c.nombre AS cliente_nombre, c.apellido AS cliente_apellido, c.telefono AS cliente_telefono
       FROM ventas v JOIN clientes c ON c.id = v.cliente_id WHERE v.id = ?`,
      [req.params.id]
    );
    if (!ventas.length) throw new HttpError(404, 'Venta no encontrada.');

    const detalles = await query(
      `SELECT dv.id, dv.cantidad, dv.precio_unitario, dv.subtotal,
              p.id AS producto_id, p.nombre AS producto_nombre, p.imagen AS producto_imagen
       FROM detalle_ventas dv JOIN productos p ON p.id = dv.producto_id
       WHERE dv.venta_id = ? ORDER BY dv.id`,
      [req.params.id]
    );

    res.json({ ok: true, data: { ...ventas[0], items: detalles } });
  } catch (error) {
    next(error);
  }
});

router.post('/ventas', async (req, res, next) => {
  const conn = await getConnection();
  try {
    const body = req.body || {};
    const cliente_id = Number(body.cliente_id);
    const fecha = toDate(body.fecha);
    const observaciones = clean(body.observaciones, 255);
    const { errors, items } = validateItems(body.items);
    if (errors.length) throw new HttpError(400, 'Revisá los datos de la venta.', errors);
    if (!fecha) throw new HttpError(400, 'La fecha no es válida.', { fecha: 'Fecha inválida.' });

    await conn.beginTransaction();

    const clientes = await conn.query('SELECT id FROM clientes WHERE id = ?', [cliente_id]);
    if (!clientes[0].length) throw new HttpError(400, 'Elegí un cliente válido.', { cliente_id: 'Cliente inválido.' });

    const detalles = await validarProductos(conn, items);
    const total = detalles.reduce((sum, item) => sum + item.subtotal, 0);

    const [venta] = await conn.query(
      'INSERT INTO ventas (cliente_id, fecha, total, observaciones) VALUES (?, ?, ?, ?)',
      [cliente_id, fecha, total, observaciones]
    );
    const ventaId = venta.insertId;

    for (const item of detalles) {
      await conn.query(
        `INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [ventaId, item.producto_id, item.cantidad, item.precio_unitario, item.subtotal]
      );
      await conn.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [item.cantidad, item.producto_id]);
    }

    await conn.commit();
    res.status(201).json({ ok: true, data: { id: ventaId, total } });
  } catch (error) {
    await conn.rollback();
    next(error);
  } finally {
    conn.release();
  }
});

router.put('/ventas/:id', async (req, res, next) => {
  const conn = await getConnection();
  try {
    const id = Number(req.params.id);
    const body = req.body || {};
    const cliente_id = Number(body.cliente_id);
    const fecha = toDate(body.fecha);
    const observaciones = clean(body.observaciones, 255);
    const { errors, items } = validateItems(body.items);
    if (errors.length) throw new HttpError(400, 'Revisá los datos de la venta.', errors);
    if (!fecha) throw new HttpError(400, 'La fecha no es válida.', { fecha: 'Fecha inválida.' });

    await conn.beginTransaction();

    const ventas = await conn.query('SELECT id FROM ventas WHERE id = ? FOR UPDATE', [id]);
    if (!ventas[0].length) throw new HttpError(404, 'Venta no encontrada.');

    const clientes = await conn.query('SELECT id FROM clientes WHERE id = ?', [cliente_id]);
    if (!clientes[0].length) throw new HttpError(400, 'Elegí un cliente válido.', { cliente_id: 'Cliente inválido.' });

    const anteriores = await conn.query('SELECT producto_id, cantidad FROM detalle_ventas WHERE venta_id = ?', [id]);
    for (const item of anteriores[0]) {
      await conn.query('UPDATE productos SET stock = stock + ? WHERE id = ?', [item.cantidad, item.producto_id]);
    }

    const detalles = await validarProductos(conn, items);
    const total = detalles.reduce((sum, item) => sum + item.subtotal, 0);

    await conn.query('DELETE FROM detalle_ventas WHERE venta_id = ?', [id]);
    for (const item of detalles) {
      await conn.query(
        `INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [id, item.producto_id, item.cantidad, item.precio_unitario, item.subtotal]
      );
      await conn.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [item.cantidad, item.producto_id]);
    }

    await conn.query(
      'UPDATE ventas SET cliente_id = ?, fecha = ?, total = ?, observaciones = ? WHERE id = ?',
      [cliente_id, fecha, total, observaciones, id]
    );

    await conn.commit();
    res.json({ ok: true, data: { id, total } });
  } catch (error) {
    await conn.rollback();
    next(error);
  } finally {
    conn.release();
  }
});

router.delete('/ventas/:id', async (req, res, next) => {
  const conn = await getConnection();
  try {
    const id = Number(req.params.id);
    await conn.beginTransaction();

    const ventas = await conn.query('SELECT id FROM ventas WHERE id = ? FOR UPDATE', [id]);
    if (!ventas[0].length) throw new HttpError(404, 'Venta no encontrada.');

    const detalles = await conn.query('SELECT producto_id, cantidad FROM detalle_ventas WHERE venta_id = ?', [id]);
    for (const item of detalles[0]) {
      await conn.query('UPDATE productos SET stock = stock + ? WHERE id = ?', [item.cantidad, item.producto_id]);
    }

    await conn.query('DELETE FROM detalle_ventas WHERE venta_id = ?', [id]);
    await conn.query('DELETE FROM ventas WHERE id = ?', [id]);

    await conn.commit();
    res.json({ ok: true, message: 'Venta eliminada y stock restaurado.' });
  } catch (error) {
    await conn.rollback();
    next(error);
  } finally {
    conn.release();
  }
});

module.exports = router;
