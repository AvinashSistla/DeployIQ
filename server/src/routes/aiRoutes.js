const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const requireDB = require('../middleware/requireDB');
const { analyzeSchema } = require('../validators/aiValidators');
const { analyze } = require('../controllers/aiController');

const router = express.Router();

router.post('/analyze', authMiddleware, requireDB, validate(analyzeSchema), analyze);

module.exports = router;
