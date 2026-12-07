const { createLogger, format, transports } = require('winston');
const config = require('../config/app');

const logger = createLogger({
  level: process.env.LOG_LEVEL || (config.nodeEnv === 'production' ? 'http' : 'debug'),
  defaultMeta: { service: 'vertix-api' },
  format: format.combine(
    format.timestamp(),
    format.errors({ stack: true }),
    format.json()
  ),
  transports: [new transports.Console()],
});

module.exports = logger;
