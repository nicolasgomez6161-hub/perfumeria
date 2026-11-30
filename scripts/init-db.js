const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const { db } = require('../src/config');

(async () => {
  const sqlPath = path.join(__dirname, '..', 'sql', 'schema.sql');
  const sql = await fs.readFile(sqlPath, 'utf8');

  const connection = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    multipleStatements: true,
  });

  await connection.query(sql);
  await connection.end();

  console.log(`Base de datos "${db.database}" creada y lista con datos de ejemplo.`);
})().catch((error) => {
  console.error('No se pudo inicializar la base de datos:', error.message);
  console.error('Verificá que MySQL de XAMPP esté corriendo y que DB_USER/DB_PASSWORD sean correctos.');
  process.exit(1);
});
