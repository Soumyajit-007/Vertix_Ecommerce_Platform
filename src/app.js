const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const { rateLimit } = require('express-rate-limit');
const config = require('./config/app');
const logger = require('./utils/logger');
const AppError = require('./utils/AppError');
const apiRoutes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');
const notFound = require('./middlewares/notFound');
const openApiSpec = require('./docs/openapi');

const app = express();

app.disable('x-powered-by');
const configuredProxy = process.env.TRUST_PROXY === 'true'
  ? true
  : (Number(process.env.TRUST_PROXY) || false);
app.set('trust proxy', config.isVercel ? 1 : configuredProxy);

app.use((req, res, next) => {
  const incomingRequestId = req.get('x-request-id');
  req.id = incomingRequestId && /^[A-Za-z0-9._-]{1,128}$/.test(incomingRequestId)
    ? incomingRequestId
    : crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
});

app.use(helmet());
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
    return callback(new AppError('Origin is not allowed by CORS', 403, 'CORS_ORIGIN_DENIED'));
  },
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(morgan((tokens, req, res) => [
  tokens['remote-addr'](req, res),
  req.id,
  tokens.method(req, res),
  req.path,
  tokens.status(req, res),
  `${tokens['response-time'](req, res)}ms`,
].filter(Boolean).join(' '), {
  stream: { write: (message) => logger.http(message.trim()) },
}));

const apiRateLimit = rateLimit({
  validate: { forwardedHeader: !config.isVercel },
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(req, res) {
    return res.status(429).json({
      error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.', requestId: req.id },
    });
  },
});

app.get('/healthz', (req, res) => res.status(200).json({ status: 'ok' }));
app.get('/', (req, res) => res.status(200).json({
  name: 'Vertix 3D Asset Marketplace API',
  version: '1.0.0',
  apiBase: '/api/v1',
  documentation: '/api-docs',
  health: '/api/v1/health',
}));
app.get('/api-docs.json', (req, res) => res.json(openApiSpec));
app.use('/api-docs', helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    baseUri: ["'self'"],
    fontSrc: ["'self'", 'https:', 'data:'],
    formAction: ["'self'"],
    frameAncestors: ["'self'"],
    imgSrc: ["'self'", 'data:'],
    objectSrc: ["'none'"],
    scriptSrc: ["'self'", "'unsafe-inline'"],
    scriptSrcAttr: ["'none'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
  },
}));
app.use('/api-docs', require('swagger-ui-express').serve, require('swagger-ui-express').setup(openApiSpec));
app.use('/api/v1', apiRateLimit, apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
