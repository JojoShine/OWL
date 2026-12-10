jest.mock('dotenv', () => ({ config: jest.fn() }));
jest.mock('../../src/shared/http/requestLogger', () => ({
  accessLogMiddleware: (req, res, next) => next(),
  operationLogMiddleware: (req, res, next) => next(),
}));

const { createHttpApp } = require('../../src/shared/http/app');
const { IncomingMessage, ServerResponse } = require('node:http');
const { Socket } = require('node:net');

const maskingMiddleware = (req, res, next) => next();

async function get(app, path) {
  const socket = new Socket();
  Object.defineProperty(socket, 'remoteAddress', { value: '127.0.0.1' });
  const request = new IncomingMessage(socket);
  request.method = 'GET';
  request.url = path;
  request.headers = { origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',')[0] };
  const response = new ServerResponse(request);
  await new Promise(resolve => {
    response.end = resolve;
    app.handle(request, response);
  });
  return response;
}

it('exposes the rate-limit wait time to cross-origin browsers', async () => {
  const app = createHttpApp({ maskingMiddleware });
  app.get('/api/test', (req, res) => res.send('ok'));
  const response = await get(app, '/api/test');
  expect(response.statusCode).toBe(200);
  expect(response.getHeader('Access-Control-Expose-Headers')).toBe('Retry-After');
});

it('does not count health and monitor requests against the shared API limit', async () => {
  const env = jest.replaceProperty(process, 'env', { ...process.env, RATE_LIMIT_MAX: '2' });
  try {
    const app = createHttpApp({ maskingMiddleware });
    app.get(['/api/health', '/api/system/monitor/metrics', '/api/system/monitor-other', '/api/test'], (req, res) => res.send('ok'));

    expect((await get(app, '/api/health?probe=1')).getHeader('X-RateLimit-Remaining')).toBeUndefined();
    expect((await get(app, '/api/system/monitor/metrics')).getHeader('X-RateLimit-Remaining')).toBeUndefined();
    expect((await get(app, '/api/system/monitor-other')).getHeader('X-RateLimit-Remaining')).toBe('1');
    expect((await get(app, '/api/test')).statusCode).toBe(200);
    expect((await get(app, '/api/test')).statusCode).toBe(429);
    expect((await get(app, '/api/health')).statusCode).toBe(200);
  } finally {
    env.restore();
  }
});
