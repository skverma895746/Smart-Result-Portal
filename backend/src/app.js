const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();

const configuredOrigins = (process.env.FRONTEND_URL || process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...configuredOrigins
];

// Middlewares
app.use(express.json());
app.use(cookieParser());

// CORS Configuration (Cookies frontend se pass karne ke liye mandatory hai)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  })
);

// Routes Setup
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/results', require('./routes/publicRoutes'));

// Base Route
app.get('/', (req, res) => {
  res.send('College CT Result Management System API is running...');
});

module.exports = app;
