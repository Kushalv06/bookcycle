// BookCycle backend - entry point
const express = require('express');
const cors = require('cors');
const config = require('./services/config');
const { seedIfEmpty } = require('./seed');

seedIfEmpty(); // creates data/db.json with demo data on fresh deployments (e.g. Render)

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Simple log so you can see requests coming from the phone/emulator
app.use((req, res, next) => {
  console.log(`${new Date().toLocaleTimeString()}  ${req.method} ${req.url}`);
  next();
});

// Health check - open http://localhost:5000/ in a browser to test
app.get('/', (req, res) => res.json({ message: 'BookCycle API is running' }));

// Rules shown in the app (loan period, demo mode)
app.get('/api/config', (req, res) =>
  res.json({ demo: config.DEMO, loanText: config.loanText, lostText: config.lostText })
);

app.use('/api/auth', require('./routes/auth'));
app.use('/api/books', require('./routes/books'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/wallet', require('./routes/wallet'));
app.use('/api/loans', require('./routes/loans'));
app.use('/api/wants', require('./routes/wants'));
app.use('/api/admin', require('./routes/admin'));

// '0.0.0.0' lets the emulator and real phones on the same Wi-Fi reach the server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`BookCycle API running on port ${PORT}`);
  if (config.DEMO) console.log('DEMO MODE: loans last 2 minutes');
});
