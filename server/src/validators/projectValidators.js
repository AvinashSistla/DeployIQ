const { z } = require('zod');

const repositoryUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => value === '' || /^https?:\/\/[^\s]+$/i.test(value),
    'Repository URL must be a valid http(s) URL'
  );

const createProjectSchema = z
  .object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(120),
    description: z.string().trim().max(2000).optional().default(''),
    repositoryUrl: repositoryUrl.optional().default('')
  })
  .strict();

const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(120).optional(),
    description: z.string().trim().max(2000).optional(),
    repositoryUrl: repositoryUrl.optional()
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'At least one field is required');

module.exports = { createProjectSchema, updateProjectSchema };
