
const cors = require('cors');

try {
  process.loadEnvFile(require('node:path').join(__dirname, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err; // no .env file is fine on Render
}

const cors = require("cors");

app.use(cors({
  origin: "https://brainy-mediumspringgreen-mule-35.hostingersite.com",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));

const app = require('./app');
const { port } = require('./config');

app.listen(port, () => console.log(`Server running on port ${port}`));