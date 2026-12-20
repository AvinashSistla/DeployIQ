// Simulates a server without GEMINI_API_KEY configured.
process.env.GEMINI_API_KEY = '';

const request = require('supertest');
const app = require('../src/app');
const { connect, disconnect, registerUser } = require('./helpers');

let user;

beforeAll(async () => {
  await connect();
  user = await registerUser(app);
});

afterAll(async () => {
  await disconnect();
});

describe('AI analysis without GEMINI_API_KEY', () => {
  it('fails gracefully with a clear 503 message and does not fabricate a response', async () => {
    const res = await request(app)
      .post('/api/ai/analyze')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ logs: 'ERROR: build failed with exit code 1' });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/GEMINI_API_KEY/);
    expect(res.body.data).toBeUndefined();
  });
});
