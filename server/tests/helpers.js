const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

let mongo;

const connect = async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
};

const clear = async () => {
  const collections = mongoose.connection.collections;
  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
};

const disconnect = async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
};

const registerUser = async (app, overrides = {}) => {
  const payload = {
    name: 'Test User',
    email: `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@example.com`,
    password: 'password123',
    ...overrides
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { ...res.body.data, email: payload.email, password: payload.password };
};

module.exports = { connect, clear, disconnect, registerUser };
