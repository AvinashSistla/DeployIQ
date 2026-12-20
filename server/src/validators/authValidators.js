const { z } = require('zod');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().toLowerCase().email('A valid email is required'),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(72, 'Password must be at most 72 characters')
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('A valid email is required'),
    password: z.string().min(1, 'Password is required')
  })
  .strict();

module.exports = { registerSchema, loginSchema };
