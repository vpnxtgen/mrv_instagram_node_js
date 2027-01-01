const express = require('express');
const postRoutes = require('./routes/post.routes');
const cors = require('cors');

const app = express();
app.use(express.json({ limit: '1mb' }));

app.use(cors({
  origin: "https://brainy-mediumspringgreen-mule-35.hostingersite.com",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));

app.get('/', (req, res) => {
  res.json({ ok: true, service: 'instagram-publisher' });
});

app.use(postRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
