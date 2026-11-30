const app = require('./src/app');
const { port } = require('./src/config');

app.listen(port, () => {
  console.log(`Aroma · Perfumería corriendo en http://localhost:${port}`);
});
