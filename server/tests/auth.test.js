const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { connect, clear, disconnect, registerUser } = require('./helpers');

beforeAll(async () => {
  await connect();
});

afterEach(async () => {
  await clear();
});

afterAll(async () => {
  await disconnect();
});

describe('Auth', () => {
  it('registers a new user and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Avinash',
      email: 'avinash@example.com',
      password: 'secret123'
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ name: 'Avinash', email: 'avinash@example.com' });
    expect(res.body.data.user.password).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('secret123');
  });

  it('rejects duplicate registration', async () => {
    await registerUser(app, { email: 'dupe@example.com' });
    const res = await request(app).post('/api/auth/register').send({
      name: 'Another',
      email: 'dupe@example.com',
      password: 'password123'
    });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid registration payloads', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123'
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email/i);
    expect(res.body.error).toMatch(/password/i);
  });

  it('logs in with valid credentials', async () => {
    const user = await registerUser(app, { email: 'login@example.com', password: 'password123' });
    const res = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'password123'
    });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.id).toBe(user.user.id);
  });

  it('rejects invalid login with 401', async () => {
    await registerUser(app, { email: 'invalid@example.com', password: 'password123' });

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'invalid@example.com', password: 'wrongpassword' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.success).toBe(false);

    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(unknownEmail.status).toBe(401);
  });

  it('returns the current user for a valid token', async () => {
    const user = await registerUser(app, { email: 'me@example.com' });
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${user.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('me@example.com');
  });

  it('blocks protected routes without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks protected routes with an invalid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.jwt');
    expect(res.status).toBe(401);
  });

  it('blocks protected routes with an expired token', async () => {
    const user = await registerUser(app);
    const expired = jwt.sign({ id: user.user.id, email: user.email }, process.env.JWT_SECRET, {
      expiresIn: -10
    });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/expired/i);
  });

  it('rejects malformed JSON bodies', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
