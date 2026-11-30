class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

const clean = (value, max = 255) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text ? text.slice(0, max) : null;
};

const toDate = (value) => {
  if (!value) return new Date();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

function validateProducto(body) {
  const errors = {};
  const nombre = clean(body.nombre, 100);
  const marca = clean(body.marca, 60);
  const descripcion = clean(body.descripcion, 1000);
  const imagen = clean(body.imagen, 500);
  const precio = Number(body.precio);
  const stock = Number(body.stock);
  const categoria_id = Number(body.categoria_id);

  if (!nombre) errors.nombre = 'Ingresá el nombre del perfume.';
  if (!marca) errors.marca = 'Ingresá la marca.';
  if (!Number.isFinite(precio) || precio <= 0) errors.precio = 'El precio debe ser mayor a 0.';
  if (!Number.isInteger(stock) || stock < 0) errors.stock = 'El stock debe ser un número entero positivo.';
  if (!Number.isInteger(categoria_id) || categoria_id <= 0) errors.categoria_id = 'Elegí una categoría.';

  return {
    errors,
    values: { nombre, marca, descripcion, imagen, precio, stock, categoria_id },
  };
}

function validateCliente(body) {
  const errors = {};
  const nombre = clean(body.nombre, 60);
  const apellido = clean(body.apellido, 60);
  const telefono = clean(body.telefono, 30);
  const email = clean(body.email, 120);
  const direccion = clean(body.direccion, 180);

  if (!nombre) errors.nombre = 'Ingresá el nombre.';
  if (!apellido) errors.apellido = 'Ingresá el apellido.';
  if (!telefono) errors.telefono = 'Ingresá un teléfono.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'El correo no es válido.';

  return { errors, values: { nombre, apellido, telefono, email, direccion } };
}

function validateItems(items) {
  const errors = [];
  if (!Array.isArray(items) || items.length === 0) {
    return { errors: ['Agregá al menos un perfume a la venta.'], items: [] };
  }

  const agrupados = new Map();
  items.forEach((item, index) => {
    const producto_id = Number(item && item.producto_id);
    const cantidad = Number(item && item.cantidad);
    if (!Number.isInteger(producto_id) || producto_id <= 0) {
      errors.push(`Perfume inválido en la fila ${index + 1}.`);
    } else if (!Number.isInteger(cantidad) || cantidad <= 0) {
      errors.push(`Cantidad inválida en la fila ${index + 1}.`);
    } else {
      agrupados.set(producto_id, (agrupados.get(producto_id) || 0) + cantidad);
    }
  });

  return {
    errors,
    items: [...agrupados].map(([producto_id, cantidad]) => ({ producto_id, cantidad })),
  };
}

module.exports = {
  HttpError,
  clean,
  toDate,
  validateProducto,
  validateCliente,
  validateItems,
};
