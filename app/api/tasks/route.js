import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Task from '@/models/Task';
import { withAuth } from '@/lib/middleware';
import { encrypt, decrypt } from '@/lib/crypto';

const VALID_STATUSES = ['todo', 'in-progress', 'completed'];
const VALID_SORT_FIELDS = ['createdAt', 'title'];
const VALID_SORT_ORDERS = ['asc', 'desc'];
const MAX_LIMIT = 50;

/**
 * Decrypts a task's title and description before returning to client.
 */
function decryptTask(task) {
  const obj = task.toObject ? task.toObject() : { ...task };
  return {
    ...obj,
    id: obj._id?.toString(),
    title: decrypt(obj.title),
    description: obj.description ? decrypt(obj.description) : '',
  };
}

/**
 * GET /api/tasks
 * Retrieves paginated, filtered, and searched tasks for the authenticated user.
 */
async function getTasksHandler(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    // Parse query params
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)));
    const status = searchParams.get('status') || '';
    const search = searchParams.get('search') || '';
    const sortBy = VALID_SORT_FIELDS.includes(searchParams.get('sortBy'))
      ? searchParams.get('sortBy')
      : 'createdAt';
    const sortOrder = VALID_SORT_ORDERS.includes(searchParams.get('sortOrder'))
      ? searchParams.get('sortOrder')
      : 'desc';

    // Build filter
    const filter = { userId: request.user.id };

    if (status && VALID_STATUSES.includes(status)) {
      filter.status = status;
    }

    // Note: Since titles are AES encrypted, text search is not possible on DB level.
    // We fetch all matching docs and filter in memory for search.
    // For large datasets, consider a separate plaintext search index.

    const skip = (page - 1) * limit;
    const sortObj = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    let tasks;
    let total;

    if (search) {
      // Fetch all tasks for this user+status filter, then decrypt + search in memory
      const allTasks = await Task.find(filter).sort(sortObj).lean();
      const decryptedAll = allTasks.map((t) => ({
        ...t,
        id: t._id?.toString(),
        title: decrypt(t.title),
        description: t.description ? decrypt(t.description) : '',
      }));

      const searchLower = search.toLowerCase();
      const filtered = decryptedAll.filter(
        (t) =>
          t.title.toLowerCase().includes(searchLower) ||
          (t.description && t.description.toLowerCase().includes(searchLower))
      );

      total = filtered.length;
      tasks = filtered.slice(skip, skip + limit);
    } else {
      total = await Task.countDocuments(filter);
      const rawTasks = await Task.find(filter).sort(sortObj).skip(skip).limit(limit).lean();
      tasks = rawTasks.map((t) => ({
        ...t,
        id: t._id?.toString(),
        title: decrypt(t.title),
        description: t.description ? decrypt(t.description) : '',
      }));
    }

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json(
      {
        success: true,
        data: {
          tasks,
          pagination: {
            total,
            page,
            limit,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
          },
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[GET /api/tasks] Error:', error.message);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch tasks' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tasks
 * Creates a new task for the authenticated user.
 */
async function createTaskHandler(request) {
  try {
    await connectDB();

    const body = await request.json();
    const { title, description, status } = body;

    // Validation
    const errors = [];

    if (!title || typeof title !== 'string') {
      errors.push({ field: 'title', message: 'Title is required' });
    } else if (title.trim().length < 3 || title.trim().length > 100) {
      errors.push({ field: 'title', message: 'Title must be between 3 and 100 characters' });
    }

    if (description && typeof description === 'string' && description.trim().length > 1000) {
      errors.push({ field: 'description', message: 'Description cannot exceed 1000 characters' });
    }

    if (status && !VALID_STATUSES.includes(status)) {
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

    // Encrypt sensitive fields before saving
    const encryptedTitle = encrypt(title.trim());
    const encryptedDescription = description ? encrypt(description.trim()) : '';

    const task = await Task.create({
      userId: request.user.id,
      title: encryptedTitle,
      description: encryptedDescription,
      status: status || 'todo',
    });

    // Decrypt before returning to client
    const taskObj = task.toObject();
    const responseTask = {
      ...taskObj,
      id: taskObj._id?.toString(),
      title: decrypt(taskObj.title),
      description: taskObj.description ? decrypt(taskObj.description) : '',
    };

    return NextResponse.json(
      { success: true, message: 'Task created successfully', data: { task: responseTask } },
      { status: 201 }
    );
  } catch (error) {
    console.error('[POST /api/tasks] Error:', error.message);
    return NextResponse.json(
      { success: false, message: 'Failed to create task' },
      { status: 500 }
    );
  }
}

export const GET = withAuth(getTasksHandler);
export const POST = withAuth(createTaskHandler);
