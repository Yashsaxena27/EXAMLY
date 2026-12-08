import { z } from 'zod';

const optionSchema = z
  .string()
  .trim()
  .min(1, 'Option text cannot be empty')
  .max(500, 'Option text cannot exceed 500 characters');

export const createQuestionSchema = z.object({
  questionText: z
    .string()
    .trim()
    .min(5, 'Question text must be at least 5 characters')
    .max(2000, 'Question text cannot exceed 2000 characters'),
  options: z
    .array(optionSchema)
    .length(4, 'Exactly 4 options are required'),
  correctOptionIndex: z
    .number({ message: 'Correct option index must be a number' })
    .int('Correct option index must be an integer')
    .min(0, 'Correct option index must be between 0 and 3')
    .max(3, 'Correct option index must be between 0 and 3'),
  explanation: z
    .string()
    .trim()
    .min(3, 'Explanation must be at least 3 characters')
    .max(2000, 'Explanation cannot exceed 2000 characters'),
  category: z
    .string()
    .trim()
    .min(2, 'Category must be at least 2 characters')
    .max(60, 'Category cannot exceed 60 characters'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  isActive: z.boolean().optional().default(true),
});

export const updateQuestionSchema = createQuestionSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one valid field must be provided for update',
  });
