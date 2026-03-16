import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Task from '@/models/Task';
import { withAuth } from '@/lib/middleware';
import { encrypt, decrypt } from '@/lib/crypto';

const VALID_STATUSES = ['todo', 'in-progress', 'completed'];

function decryptTask(taskObj) {
  return {
    ...taskObj,
    id: taskObj._id?.toString(),
    title: decrypt(taskObj.title),
    description: taskObj.description ? decrypt(taskObj.description) : '',
  };
}

/**
 * GET /api/tasks/[id]
 * Returns a single task by ID — only if it belongs to the authenticated user.
 */
async function getOneTaskHandler(request, { params }) {
  try {
    await connectDB();

    const task = await Task.findOne({
      _id: params.id,
      userId: request.user.id, // Prevents horizontal privilege escalation
    }).lean();

    if (!task) {
      return NextResponse.json(
        { success: false, message: 'Task not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data: { task: decryptTask(task) } },
      { status: 200 }
    );
  } catch (error) {
    console.error('[GET /api/tasks/:id] Error:', error.message);
    if (error.name === 'CastError') {
      return NextResponse.json({ success: false, message: 'Invalid task ID' }, { status: 404 });
    }
    return NextResponse.json({ success: false, message: 'Failed to fetch task' }, { status: 500 });
  }
}

/**
 * PUT /api/tasks/[id]
 * Updates a task — only if it belongs to the authenticated user.
 */
async function updateTaskHandler(request, { params }) {
  try {
    await connectDB();

    const task = await Task.findOne({ _id: params.id, userId: request.user.id });

    if (!task) {
      return NextResponse.json(
        { success: false, message: 'Task not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { title, description, status } = body;

    const errors = [];

    if (title !== undefined) {
      if (typeof title !== 'string') {
        errors.push({ field: 'title', message: 'Title must be a string' });
      } else if (title.trim().length < 3 || title.trim().length > 100) {
        errors.push({ field: 'title', message: 'Title must be between 3 and 100 characters' });
      }
    }

    if (description !== undefined && description !== null) {
      if (typeof description === 'string' && description.trim().length > 1000) {
        errors.push({ field: 'description', message: 'Description cannot exceed 1000 characters' });
      }
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      errors.push({
        field: 'status',
        message: 'Status must be one of: todo, in-progress, completed',
      });
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { success: false, message: 'Validation failed', errors },
        { status: 400 }
      );
    }

    // Update only provided fields, re-encrypting title/description
    if (title !== undefined) task.title = encrypt(title.trim());
    if (description !== undefined)
      task.description = description ? encrypt(description.trim()) : '';
    if (status !== undefined) task.status = status;

    await task.save();

    const taskObj = task.toObject();
    return NextResponse.json(
      { success: true, message: 'Task updated successfully', data: { task: decryptTask(taskObj) } },
      { status: 200 }
    );
  } catch (error) {
    console.error('[PUT /api/tasks/:id] Error:', error.message);
    if (error.name === 'CastError') {
      return NextResponse.json({ success: false, message: 'Invalid task ID' }, { status: 404 });
    }
    return NextResponse.json({ success: false, message: 'Failed to update task' }, { status: 500 });
  }
}

/**
 * DELETE /api/tasks/[id]
 * Deletes a task — only if it belongs to the authenticated user.
 */
async function deleteTaskHandler(request, { params }) {
  try {
    await connectDB();

    const task = await Task.findOneAndDelete({
      _id: params.id,
      userId: request.user.id, // Prevents horizontal privilege escalation
    });

    if (!task) {
      return NextResponse.json(
        { success: false, message: 'Task not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Task deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[DELETE /api/tasks/:id] Error:', error.message);
    if (error.name === 'CastError') {
      return NextResponse.json({ success: false, message: 'Invalid task ID' }, { status: 404 });
    }
    return NextResponse.json({ success: false, message: 'Failed to delete task' }, { status: 500 });
  }
}

export const GET = withAuth(getOneTaskHandler);
export const PUT = withAuth(updateTaskHandler);
export const DELETE = withAuth(deleteTaskHandler);
