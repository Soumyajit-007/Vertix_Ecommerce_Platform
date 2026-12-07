require('dotenv').config();

const cloudSqlInstance = process.env.CLOUD_SQL_CONNECTION_NAME;
const socketPath = process.env.INSTANCE_UNIX_SOCKET
  || (cloudSqlInstance ? `/cloudsql/${cloudSqlInstance}` : undefined);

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
