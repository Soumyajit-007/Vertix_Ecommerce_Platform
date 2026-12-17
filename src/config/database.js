const { Sequelize } = require('sequelize');
const mysql2 = require('mysql2');
require('dotenv').config();
const mysqlTransport = require('./mysqlTransport');
const poolMax = Number.parseInt(process.env.DB_POOL_MAX, 10) || 5;

const sequelize = new Sequelize(
  process.env.DB_NAME || 'asset_marketplace_dev',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    dialectModule: mysql2,
    logging: false,
    pool: { max: poolMax, min: 0, acquire: 30000, idle: 10000 },
    define: { underscored: true, timestamps: true },
    ...mysqlTransport,
  }
);

module.exports = sequelize;
