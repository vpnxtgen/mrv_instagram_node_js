

try {
  process.loadEnvFile(require('node:path').join(__dirname, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err; // no .env file is fine on Render
}



const app = require('./app');
const { port } = require('./config');

app.listen(port, () => console.log(`Server running on port ${port}`));