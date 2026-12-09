import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      minlength: [5, 'Question text must be at least 5 characters'],
      maxlength: [2000, 'Question text cannot exceed 2000 characters'],
    },
    options: {
      type: [String],
      required: [true, 'Four options are required'],
      validate: {
        validator(arr) {
          return (
            Array.isArray(arr) &&
            arr.length === 4 &&
            arr.every((opt) => typeof opt === 'string' && opt.trim().length > 0)
          );
        },
        message: 'Exactly 4 non-empty options are required',
      },
    },
    correctOptionIndex: {
      type: Number,
      required: [true, 'Correct option index is required'],
      min: [0, 'Correct option index must be between 0 and 3'],
      max: [3, 'Correct option index must be between 0 and 3'],
      validate: {
        validator: Number.isInteger,
        message: 'Correct option index must be an integer',
      },
    },
    explanation: {
      type: String,
      required: [true, 'Explanation is required'],
      trim: true,
      minlength: [3, 'Explanation must be at least 3 characters'],
      maxlength: [2000, 'Explanation cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    seedKey: {
      type: String,
      trim: true,
      maxlength: [80, 'Seed key cannot exceed 80 characters'],
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.index({ isActive: 1, category: 1 });
questionSchema.index({ createdAt: -1 });
questionSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

const Question = mongoose.model('Question', questionSchema);

export default Question;
