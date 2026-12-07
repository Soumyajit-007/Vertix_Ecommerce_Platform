const bearer = [{ bearerAuth: [] }];
const json = (schema) => ({ required: true, content: { 'application/json': { schema } } });
const response = (description) => ({ description });
const secured = (tags, summary, responses = { 200: response('Success') }) => ({ tags, summary, security: bearer, responses });

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Vertix 3D Asset Marketplace API', version: '1.0.0',
    description: '3D asset catalog, customer commerce, entitlement downloads, and admin management. Checkout is demo-only and does not process payments.',
  },
  servers: [{ url: '/api/v1' }],
  tags: ['Health', 'Authentication', 'Catalog', 'Customer commerce', 'Customer library', 'Admin assets', 'Admin categories'].map((name) => ({ name })),
  paths: {
    '/health': { get: { tags: ['Health'], summary: 'API process health', responses: { 200: response('API is running') } } },
    '/ready': { get: { tags: ['Health'], summary: 'API and database readiness', responses: { 200: response('Ready'), 503: response('Database unavailable') } } },
    '/auth/register': { post: { tags: ['Authentication'], summary: 'Register a customer account', requestBody: json({ $ref: '#/components/schemas/RegisterRequest' }), responses: { 201: response('Created; refresh token is an HTTP-only cookie'), 400: response('Invalid request'), 409: response('Email already registered') } } },
    '/auth/login': { post: { tags: ['Authentication'], summary: 'Sign in', requestBody: json({ $ref: '#/components/schemas/LoginRequest' }), responses: { 200: response('Signed in'), 401: response('Invalid credentials') } } },
    '/auth/refresh-token': { post: { tags: ['Authentication'], summary: 'Rotate refresh token', security: [{ refreshCookie: [] }], responses: { 200: response('Tokens rotated'), 401: response('Invalid refresh token') } } },
    '/auth/logout': { post: { tags: ['Authentication'], summary: 'Revoke current session', security: [{ refreshCookie: [] }], responses: { 204: response('Signed out') } } },
    '/auth/me': { get: secured(['Authentication'], 'Get current account') },
    '/categories': { get: { tags: ['Catalog'], summary: 'List active catalog categories', responses: { 200: response('Categories') } } },
    '/assets': { get: { tags: ['Catalog'], summary: 'Browse published assets with search, filters, sorting, and pagination', parameters: [
      ...['page', 'limit', 'search', 'category', 'format', 'tag', 'minPrice', 'maxPrice', 'sort'].map((name) => ({ in: 'query', name, schema: { type: name === 'page' || name === 'limit' ? 'integer' : 'string' } })),
    ], responses: { 200: response('Assets and pagination metadata') } } },
    '/assets/{slug}': { get: { tags: ['Catalog'], summary: 'Get a published asset listing', parameters: [{ in: 'path', name: 'slug', required: true, schema: { type: 'string' } }], responses: { 200: response('Asset details'), 404: response('Asset not found') } } },
    '/cart': { get: secured(['Customer commerce'], 'Get cart'), delete: { ...secured(['Customer commerce'], 'Clear cart', { 204: response('Cart cleared') }), responses: { 204: response('Cart cleared') } } },
    '/cart/items': { post: { ...secured(['Customer commerce'], 'Add a published asset to cart'), requestBody: json({ $ref: '#/components/schemas/AssetIdRequest' }), responses: { 201: response('Cart updated'), 409: response('Asset already owned') } } },
    '/cart/items/{assetId}': { delete: { ...secured(['Customer commerce'], 'Remove asset from cart'), parameters: [{ in: 'path', name: 'assetId', required: true, schema: { type: 'string', format: 'uuid' } }] } },
    '/wishlist': { get: secured(['Customer commerce'], 'Get wishlist'), post: { ...secured(['Customer commerce'], 'Save a published asset'), requestBody: json({ $ref: '#/components/schemas/AssetIdRequest' }), responses: { 201: response('Wishlist updated') } } },
    '/wishlist/{assetId}': { delete: { ...secured(['Customer commerce'], 'Remove asset from wishlist'), parameters: [{ in: 'path', name: 'assetId', required: true, schema: { type: 'string', format: 'uuid' } }] } },
    '/orders/checkout': { post: { ...secured(['Customer commerce'], 'Create a demo order and grant asset entitlements', { 201: response('Order created with paymentMode DEMO'), 400: response('Cart is empty'), 409: response('Cart contains unavailable or owned assets') }) } },
    '/orders': { get: secured(['Customer commerce'], 'List current customer orders') },
    '/orders/{id}': { get: { ...secured(['Customer commerce'], 'Get an order'), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }] } },
    '/library': { get: secured(['Customer library'], 'List owned assets') },
    '/library/{assetId}/download': { post: { ...secured(['Customer library'], 'Create a short-lived download URL for an owned asset', { 200: response('Signed download URL'), 403: response('Entitlement required') }), parameters: [{ in: 'path', name: 'assetId', required: true, schema: { type: 'string', format: 'uuid' } }] } },
    '/admin/assets': {
      get: { ...secured(['Admin assets'], 'List assets for administration') },
      post: { tags: ['Admin assets'], summary: 'Upload a 3D asset and preview image as a draft', security: bearer, requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', required: ['title', 'description', 'price', 'modelFile', 'previewImage'], properties: { title: { type: 'string' }, description: { type: 'string' }, price: { type: 'number', minimum: 0 }, categoryId: { type: 'string', format: 'uuid' }, tags: { type: 'string' }, compatibleSoftware: { type: 'string' }, license: { type: 'string', enum: ['STANDARD', 'EXTENDED', 'EDITORIAL'] }, version: { type: 'string' }, modelFile: { type: 'string', format: 'binary' }, previewImage: { type: 'string', format: 'binary' } } } } } }, responses: { 201: response('Draft uploaded'), 403: response('Admin role required') } },
    },
    '/admin/assets/{id}': { patch: { ...secured(['Admin assets'], 'Update listing metadata'), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: json({ $ref: '#/components/schemas/AssetUpdateRequest' }) }, delete: { ...secured(['Admin assets'], 'Delete an asset without orders'), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 204: response('Deleted'), 409: response('Purchased asset cannot be deleted') } } },
    '/admin/assets/{id}/status': { patch: { ...secured(['Admin assets'], 'Publish, unpublish, or archive listing'), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: json({ type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'] } } }) } },
    '/admin/categories': { get: { ...secured(['Admin categories'], 'List all categories') }, post: { ...secured(['Admin categories'], 'Create category'), requestBody: json({ type: 'object', required: ['name'], properties: { name: { type: 'string' }, description: { type: 'string' } } }) } },
    '/admin/categories/{id}': { patch: { ...secured(['Admin categories'], 'Update category'), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: json({ type: 'object', properties: { name: { type: 'string' }, description: { type: 'string' }, isActive: { type: 'boolean' } } }) }, delete: { ...secured(['Admin categories'], 'Delete category and uncategorize its assets'), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 204: response('Deleted') } } },
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, refreshCookie: { type: 'apiKey', in: 'cookie', name: 'refreshToken' } },
    schemas: {
      RegisterRequest: { type: 'object', required: ['name', 'email', 'phone', 'password'], properties: { name: { type: 'string', minLength: 2, maxLength: 100 }, email: { type: 'string', format: 'email' }, phone: { type: 'string', pattern: '^\\+?[0-9]{10,15}$' }, password: { type: 'string', minLength: 12, maxLength: 72 } } },
      LoginRequest: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', maxLength: 72 } } },
      AssetIdRequest: { type: 'object', required: ['assetId'], properties: { assetId: { type: 'string', format: 'uuid' } } },
      AssetUpdateRequest: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' }, price: { type: 'number' }, categoryId: { type: 'string', format: 'uuid' }, tags: { type: 'string' }, compatibleSoftware: { type: 'string' }, license: { type: 'string' }, version: { type: 'string' } } },
    },
  },
};
