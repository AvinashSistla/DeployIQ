const request = require('supertest');
const app = require('../src/app');
const { connect, disconnect } = require('./helpers');

beforeAll(async () => {
  await connect();
});

afterAll(async () => {
  await disconnect();
});

describe('GET /health', () => {
  it('returns server status, timestamp and database status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toBeDefined();
    expect(new Date(res.body.timestamp).toString()).not.toBe('Invalid Date');
    expect(res.body.database.status).toBe('connected');
  });

  it('is also available at /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database.status).toBe('connected');
  });
});

describe('Unknown routes', () => {
  it('returns a 404 JSON error', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/Route not found/i);
  });
});
