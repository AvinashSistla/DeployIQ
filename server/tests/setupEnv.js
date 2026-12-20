process.env.MONGOMS_VERSION = process.env.MONGOMS_VERSION || '7.0.14';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'deployiq_test_secret_do_not_use_in_prod';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/deployiq_test';
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
