require('dotenv').config();
const mysqlTransport = require('./mysqlTransport');

const databaseConfig = {
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || null,
  database: process.env.DB_NAME || 'asset_marketplace_dev',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  dialect: 'mysql',
  ...mysqlTransport,
};

module.exports = {
  development: databaseConfig,
  test: {
    ...databaseConfig,
    database: process.env.DB_NAME_TEST || `${databaseConfig.database}_test`,
  },
  production: {
    ...databaseConfig,
    logging: false,
  },
};
