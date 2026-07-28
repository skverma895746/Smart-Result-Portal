const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();

app.set('trust proxy', 1);

const normalizeOrigin = (origin) => origin.trim().replace(/\/$/, '');

const configuredOrigins = [process.env.FRONTEND_URL, process.env.CORS_ORIGIN]
  .filter(Boolean)
  .join(',')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...configuredOrigins
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
      callback(null, true);
      return;
    }

    console.error(`Blocked by CORS: ${origin}`);
    callback(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true
};

// Middlewares
app.use(express.json());
app.use(cookieParser());

// CORS Configuration (Cookies frontend se pass karne ke liye mandatory hai)
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// Routes Setup
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/results', require('./routes/publicRoutes'));

// Base Route
app.get('/', (req, res) => {
  res.send('College CT Result Management System API is running...');
});

module.exports = app;
