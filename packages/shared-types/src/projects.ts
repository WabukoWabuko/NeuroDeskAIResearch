import { z } from 'zod';

export const ProjectSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional(),
  userId: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const DocumentSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  title: z.string(),
  sourceType: z.enum(['pdf', 'docx', 'url', 'youtube', 'note']),
  filePath: z.string().optional(),
  mimeType: z.string(),
  size: z.number().optional(),
  uploadedAt: z.string().datetime(),
  metadata: z.record(z.any()).default({}),
  chunkCount: z.number().default(0),
});

export type Project = z.infer<typeof ProjectSchema>;
export type Document = z.infer<typeof DocumentSchema>;