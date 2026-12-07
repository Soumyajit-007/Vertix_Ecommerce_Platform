require('dotenv').config();
const fs = require('fs');
const cloudSqlConnectionName = process.env.CLOUD_SQL_CONNECTION_NAME;
const socketPath = process.env.INSTANCE_UNIX_SOCKET
  || (cloudSqlConnectionName ? `/cloudsql/${cloudSqlConnectionName}` : undefined);
const sslEnabled = process.env.DB_SSL === 'true';
const sslCa = process.env.DB_SSL_CA_PATH
  ? fs.readFileSync(process.env.DB_SSL_CA_PATH, 'utf8')
  : process.env.DB_SSL_CA;

const databaseConfig = {
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || null,
  database: process.env.DB_NAME || 'asset_marketplace_dev',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  dialect: 'mysql',
  dialectOptions: {
    charset: 'utf8mb4',
    connectTimeout: 10000,
    ...(socketPath ? { socketPath } : {}),
    ...(sslEnabled ? { ssl: { rejectUnauthorized: true, ...(sslCa ? { ca: sslCa } : {}) } } : {}),
  },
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
