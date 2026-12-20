const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');

const PORT = Number(env.PORT) || 5000;

const start = async () => {
  const connection = await connectDB();
  if (!connection) {
    console.warn(
      'Starting API without a MongoDB connection. Endpoints that need the database will return 503 until MongoDB is available.'
    );
  }

  const server = app.listen(PORT, () => {
    console.log(`DeployIQ API running on http://localhost:${PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      const mongoose = require('mongoose');
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

start();
