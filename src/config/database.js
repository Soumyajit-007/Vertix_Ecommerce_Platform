const { Sequelize } = require('sequelize');
require('dotenv').config();

const cloudSqlInstance = process.env.CLOUD_SQL_CONNECTION_NAME;
const socketPath = process.env.INSTANCE_UNIX_SOCKET
  || (cloudSqlInstance ? `/cloudsql/${cloudSqlInstance}` : undefined);
const poolMax = Number.parseInt(process.env.DB_POOL_MAX, 10) || 5;

const sequelize = new Sequelize(
  process.env.DB_NAME || 'asset_marketplace_dev',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: false,
    pool: { max: poolMax, min: 0, acquire: 30000, idle: 10000 },
    define: { underscored: true, timestamps: true },
    dialectOptions: {
      charset: 'utf8mb4',
      connectTimeout: 10000,
      ...(socketPath ? { socketPath } : {}),
    },
  }
);

module.exports = sequelize;
