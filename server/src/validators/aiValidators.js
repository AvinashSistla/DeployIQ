const { z } = require('zod');

const analyzeSchema = z
  .object({
    deploymentId: z.string().trim().optional(),
    logs: z.union([z.string(), z.array(z.string())]).optional(),
    context: z.string().trim().max(2000).optional()
  })
  .strict()
  .refine((data) => data.deploymentId || (data.logs && data.logs.length > 0), {
    message: 'Provide a deploymentId or deployment logs to analyse'
  });

module.exports = { analyzeSchema };
