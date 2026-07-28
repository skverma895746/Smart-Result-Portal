const dotenv = require('dotenv');

// Environment variables load karo
dotenv.config();

const connectDB = require('./src/config/db');
const app = require('./src/app');

// MongoDB Database Connect karo
connectDB();

const PORT = process.env.PORT || 5000;

// Server Listen
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
