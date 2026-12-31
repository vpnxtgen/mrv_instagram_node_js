process.loadEnvFile(require('node:path').join(__dirname, '.env'));

const app = require('./app');
const { port } = require('./config');

app.listen(port, () => console.log(`Server running on http://localhost:${port}`));