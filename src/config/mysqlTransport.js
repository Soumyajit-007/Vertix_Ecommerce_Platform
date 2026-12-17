const fs = require('fs');

const instanceConnectionName = process.env.CLOUD_SQL_CONNECTION_NAME;
const dialectOptions = { charset: 'utf8mb4', connectTimeout: 10000 };
const useConnector = process.env.CLOUD_SQL_USE_CONNECTOR === 'true'
  || (process.env.VERCEL === '1' && Boolean(instanceConnectionName));

if (useConnector) {
  if (!instanceConnectionName) throw new Error('Set CLOUD_SQL_CONNECTION_NAME to project:region:instance');
  let connector;
  module.exports = {
    dialectOptions,
    hooks: {
      async beforeConnect(config) {
        if (!connector) {
          const { Connector } = require('@google-cloud/cloud-sql-connector');
          const { JWT } = require('google-auth-library');
          const json = process.env.CLOUD_SQL_SERVICE_ACCOUNT_JSON;
          let auth;
          if (json) {
            const key = JSON.parse(json);
            if (key.type !== 'service_account' || !key.client_email || !key.private_key) {
              throw new Error('CLOUD_SQL_SERVICE_ACCOUNT_JSON must contain a Google service account key');
            }
            auth = new JWT({
              email: key.client_email,
              key: key.private_key,
              scopes: ['https://www.googleapis.com/auth/sqlservice.admin'],
            });
          }
          connector = new Connector({ auth });
        }
        const options = await connector.getOptions({ instanceConnectionName, ipType: 'PUBLIC' });
        // The connector authenticates and encrypts the stream before MySQL login.
        const { authPlugins } = require('mysql2');
        config.dialectOptions = {
          ...dialectOptions,
          ...options,
          authPlugins: {
            caching_sha2_password: authPlugins.caching_sha2_password({ overrideIsSecure: true }),
          },
        };
      },
    },
  };
} else {
  const socketPath = process.env.INSTANCE_UNIX_SOCKET
    || (instanceConnectionName && `/cloudsql/${instanceConnectionName}`);
  if (socketPath) dialectOptions.socketPath = socketPath;
  if (process.env.DB_SSL === 'true') {
    const ca = process.env.DB_SSL_CA_PATH
      ? fs.readFileSync(process.env.DB_SSL_CA_PATH, 'utf8')
      : process.env.DB_SSL_CA;
    dialectOptions.ssl = { rejectUnauthorized: true, ...(ca ? { ca } : {}) };
  }
  module.exports = { dialectOptions };
}
