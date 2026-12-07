const app = require('./app');
const config = require('./config/app');
const { sequelize } = require('./models');
const logger = require('./utils/logger');

let server;
let shuttingDown = false;

async function start() {
  config.validateEnvironment();
  await sequelize.authenticate();

  server = app.listen(config.port, '0.0.0.0', () => {
    logger.info('Vertix API listening', { port: config.port, environment: config.nodeEnv });
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('Shutting down API', { signal });

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await sequelize.close();
  process.exitCode = 0;
}

process.once('SIGINT', () => shutdown('SIGINT').catch((error) => {
  logger.error('Graceful shutdown failed', { error: error.stack || error.message });
  process.exitCode = 1;
}));
process.once('SIGTERM', () => shutdown('SIGTERM').catch((error) => {
  logger.error('Graceful shutdown failed', { error: error.stack || error.message });
  process.exitCode = 1;
}));

start().catch(async (error) => {
  logger.error('API startup failed', { error: error.stack || error.message });
  try {
    await sequelize.close();
  } finally {
    process.exitCode = 1;
  }
});
