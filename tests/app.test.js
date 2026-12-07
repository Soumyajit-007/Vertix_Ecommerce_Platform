process.env.NODE_ENV ||= 'test';
process.env.DB_NAME ||= 'vertix_test';
process.env.DB_USER ||= 'test';
process.env.JWT_ACCESS_SECRET ||= 'test-access-secret-that-is-longer-than-32-characters';
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret-that-is-longer-than-32-characters';

const request = require('supertest');
const app = require('../src/app');

describe('API smoke checks', () => {
  test('reports process health without requiring the database', async () => {
    const response = await request(app).get('/healthz');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  test('reports API health', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body.data.service).toBe('vertix-api');
  });

  test('serves the current OpenAPI catalog and commerce paths', async () => {
    const response = await request(app).get('/api-docs.json');
    expect(response.status).toBe(200);
    expect(response.body.paths['/assets']).toBeDefined();
    expect(response.body.paths['/orders/checkout']).toBeDefined();
    expect(response.body.paths['/library/{assetId}/download']).toBeDefined();
  });

  test('rejects invalid login input before attempting database access', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('protects customer and admin routes when no access token is supplied', async () => {
    const [customer, admin] = await Promise.all([
      request(app).get('/api/v1/cart'),
      request(app).get('/api/v1/admin/assets'),
    ]);
    expect(customer.status).toBe(401);
    expect(admin.status).toBe(401);
  });

  test('returns a structured 404 and request identifier for unknown routes', async () => {
    const response = await request(app).get('/api/v1/not-a-route');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.headers['x-request-id']).toBe(response.body.error.requestId);
  });
});
