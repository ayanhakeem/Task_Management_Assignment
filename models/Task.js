import mongoose from 'mongoose';

const VALID_STATUSES = ['todo', 'in-progress', 'completed'];

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [500, 'Title storage exceeded'], // Encrypted titles are longer
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description storage exceeded'], // Encrypted descriptions are longer
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: VALID_STATUSES,
        message: 'Status must be one of: todo, in-progress, completed',
      },
      default: 'todo',
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// Compound index for user's tasks by status
taskSchema.index({ userId: 1, status: 1 });

// Text index on title for search (applied to encrypted content - use regex in API instead)
taskSchema.index({ userId: 1, createdAt: -1 });

const Task = mongoose.models.Task || mongoose.model('Task', taskSchema);

export default Task;
