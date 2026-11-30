-- ============================================================
-- Aroma · Perfumería - Modelo de datos
-- 5 tablas relacionadas: categorias, productos, clientes,
-- ventas y detalle_ventas.
-- ============================================================

CREATE DATABASE IF NOT EXISTS perfumeria_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE perfumeria_db;

CREATE TABLE IF NOT EXISTS categorias (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(60) NOT NULL UNIQUE,
  descripcion VARCHAR(160) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS productos (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre       VARCHAR(100) NOT NULL,
  marca        VARCHAR(60) NOT NULL,
  descripcion  TEXT NULL,
  precio       DECIMAL(10,2) NOT NULL,
  stock        INT UNSIGNED NOT NULL DEFAULT 0,
  imagen       VARCHAR(500) NULL,
  categoria_id INT UNSIGNED NOT NULL,
  activo       TINYINT(1) NOT NULL DEFAULT 1,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_productos_categoria FOREIGN KEY (categoria_id)
    REFERENCES categorias(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_productos_categoria (categoria_id),
  INDEX idx_productos_nombre (nombre)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clientes (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre     VARCHAR(60) NOT NULL,
  apellido   VARCHAR(60) NOT NULL,
  telefono   VARCHAR(30) NOT NULL,
  email      VARCHAR(120) NULL,
  direccion  VARCHAR(180) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_clientes_nombre (nombre, apellido)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ventas (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cliente_id    INT UNSIGNED NOT NULL,
  fecha         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  observaciones VARCHAR(255) NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ventas_cliente FOREIGN KEY (cliente_id)
    REFERENCES clientes(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_ventas_cliente (cliente_id),
  INDEX idx_ventas_fecha (fecha)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalle_ventas (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  venta_id       INT UNSIGNED NOT NULL,
  producto_id    INT UNSIGNED NOT NULL,
  cantidad       INT UNSIGNED NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  subtotal       DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_detalle_venta FOREIGN KEY (venta_id)
    REFERENCES ventas(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_detalle_producto FOREIGN KEY (producto_id)
    REFERENCES productos(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_detalle_venta (venta_id),
  INDEX idx_detalle_producto (producto_id)
) ENGINE=InnoDB;

-- ============================================================
-- Datos de ejemplo
-- ============================================================

INSERT INTO categorias (id, nombre, descripcion) VALUES
  (1, 'Orientales', 'Fragancias cálidas, especiadas y envolventes'),
  (2, 'Florales',    'Flores blancas, rosas y jazmines'),
  (3, 'Amaderadas',  'Notas de madera, ámbar y cuero'),
  (4, 'Cítricas',    'Salidas frescas de limón, bergamota y naranja'),
  (5, 'Frescas',     'Aguas marinas y aromas livianos')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO productos (id, nombre, marca, descripcion, precio, stock, imagen, categoria_id, activo) VALUES
  (1, 'Aura Ámbar', 'Maison Lune', 'Vainilla, ámbar y especias dulces. 100 ml.', 128000.00, 12,
   'https://images.unsplash.com/photo-1541643600914-78b084683601?w=600&q=80', 1, 1),
  (2, 'Rosa Nuit', 'Léa Paris', 'Rosa damascena y almizcle blanco. 80 ml.', 96500.00, 18,
   'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=600&q=80', 2, 1),
  (3, 'Noir Intense', 'Aster', 'Cedro, cuero y pimienta negra. 100 ml.', 154000.00, 7,
   'https://images.unsplash.com/photo-1587017539504-67cfbddac569?w=600&q=80', 3, 1),
  (4, 'Citrus Fresh', 'Verde Studio', 'Bergamota, limón y menta. 150 ml.', 79000.00, 24,
   'https://images.unsplash.com/photo-1615634260167-c8cdede054de?w=600&q=80', 4, 1),
  (5, 'Jardín Blanco', 'Léa Paris', 'Jazmín, peonía y sándalo. 100 ml.', 112000.00, 15,
   'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=600&q=80', 2, 1),
  (6, 'Brisa Marina', 'Aster', 'Sal marina, algas y lavanda. 100 ml.', 88000.00, 20,
   'https://images.unsplash.com/photo-1608528577891-eb055944f2e7?w=600&q=80', 5, 1)
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO clientes (id, nombre, apellido, telefono, email, direccion) VALUES
  (1, 'Camila', 'Torres', '2935 441-1208', 'camila.torres@example.com', 'Av. Colón 342, Bahía Blanca'),
  (2, 'Martín', 'Quiroga', '2935 556-7781', 'martin.q@example.com', 'Zapiola 1180, Bahía Blanca'),
  (3, 'Lucía', 'Ferreyra', '2935 601-3390', NULL, 'Sarmiento 75, Punta Alta'),
  (4, 'Diego', 'Navarro', '291 450-2210', 'diego.navarro@example.com', 'Av. Alem 2100, Bahía Blanca')
ON DUPLICATE KEY UPDATE telefono = VALUES(telefono);

INSERT INTO ventas (id, cliente_id, fecha, total, observaciones) VALUES
  (1, 1, NOW() - INTERVAL 2 DAY, 286000.00, 'Retiro en local'),
  (2, 2, NOW() - INTERVAL 1 DAY, 266000.00, NULL),
  (3, 3, NOW(), 281000.00, 'Envío a domicilio')
ON DUPLICATE KEY UPDATE total = VALUES(total);

INSERT INTO detalle_ventas (id, venta_id, producto_id, cantidad, precio_unitario, subtotal) VALUES
  (1, 1, 1, 1, 128000.00, 128000.00),
  (2, 1, 4, 2, 79000.00, 158000.00),
  (3, 2, 3, 1, 154000.00, 154000.00),
  (4, 2, 5, 1, 112000.00, 112000.00),
  (5, 3, 2, 2, 96500.00, 193000.00),
  (6, 3, 6, 1, 88000.00, 88000.00)
ON DUPLICATE KEY UPDATE cantidad = VALUES(cantidad);
