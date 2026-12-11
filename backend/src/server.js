require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`SmartHire Backend API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start SmartHire server:', err.message);
    process.exit(1);
  }
};

startServer();
