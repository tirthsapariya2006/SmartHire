require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET must be set in production.');
  process.exit(1);
}

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`SmartHire Backend API running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start SmartHire server:', err.message);
    process.exit(1);
  }
};

startServer();
