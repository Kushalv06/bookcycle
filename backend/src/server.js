const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Simple request log so you can watch the app talk to the server during the demo
app.use((req, _res, next) => {
  console.log(`${new Date().toLocaleTimeString()}  ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/api/health', (_req, res) => res.json({ ok: true, app: 'BookCycle API' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/books', require('./routes/books'));
app.use('/api/exchanges', require('./routes/exchanges'));
app.use('/api/stats', require('./routes/stats'));

app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

// 0.0.0.0 so the Android emulator (10.0.2.2) and phones on Wi-Fi can reach it
app.listen(PORT, '0.0.0.0', () => {
  console.log(`BookCycle API running on http://localhost:${PORT}`);
  console.log('Health check: /api/health');
});
