import mongoose from 'mongoose';
import { z } from 'zod';

export const saveAnswerSchema = z.object({
  questionId: z
    .string()
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: 'Invalid question identifier',
    }),
  selectedOptionIndex: z
    .number({ message: 'Selected option index must be a number' })
    .int('Selected option index must be an integer')
    .min(0, 'Selected option index must be between 0 and 3')
    .max(3, 'Selected option index must be between 0 and 3'),
});
