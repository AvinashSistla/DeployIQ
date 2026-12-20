const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const requireDB = require('../middleware/requireDB');
const { registerSchema, loginSchema } = require('../validators/authValidators');
const { register, login, getMe } = require('../controllers/authController');

const router = express.Router();

router.post('/register', requireDB, validate(registerSchema), register);
router.post('/login', requireDB, validate(loginSchema), login);
router.get('/me', authMiddleware, getMe);

module.exports = router;
