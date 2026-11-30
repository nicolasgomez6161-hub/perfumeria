const express = require('express');
const { query } = require('../db');

const router = express.Router();

router.get('/categorias', async (req, res, next) => {
  try {
    const rows = await query('SELECT id, nombre, descripcion FROM categorias ORDER BY nombre');
    res.json({ ok: true, data: rows });
  } catch (error) {
    next(error);
  }
});

router.get('/resumen', async (req, res, next) => {
  try {
    const [productos, stockBajo, clientes, ventas, ultimasVentas] = await Promise.all([
      query('SELECT COUNT(*) AS total FROM productos WHERE activo = 1'),
      query(`SELECT id, nombre, stock FROM productos
             WHERE activo = 1 AND stock <= 8 ORDER BY stock ASC, nombre ASC LIMIT 5`),
      query('SELECT COUNT(*) AS total FROM clientes'),
      query('SELECT COUNT(*) AS total, COALESCE(SUM(total), 0) AS monto FROM ventas'),
      query(`SELECT v.id, v.fecha, v.total, c.nombre AS cliente_nombre, c.apellido AS cliente_apellido,
                    COUNT(dv.id) AS items
             FROM ventas v
             JOIN clientes c ON c.id = v.cliente_id
             LEFT JOIN detalle_ventas dv ON dv.venta_id = v.id
             GROUP BY v.id, v.fecha, v.total, c.nombre, c.apellido
             ORDER BY v.fecha DESC, v.id DESC
             LIMIT 5`),
    ]);

    res.json({
      ok: true,
      data: {
        productos: productos[0].total,
        clientes: clientes[0].total,
        ventas: ventas[0].total,
        facturado: Number(ventas[0].monto),
        stockBajo,
        ultimasVentas,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
