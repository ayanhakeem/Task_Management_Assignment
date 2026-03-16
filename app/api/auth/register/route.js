import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { signToken, setAuthCookie } from '@/lib/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function validateRegisterInput({ name, email, password }) {
  const errors = [];

  if (!name || typeof name !== 'string') {
    errors.push({ field: 'name', message: 'Name is required' });
  } else if (name.trim().length < 2 || name.trim().length > 50) {
    errors.push({ field: 'name', message: 'Name must be between 2 and 50 characters' });
  }

  if (!email || typeof email !== 'string') {
    errors.push({ field: 'email', message: 'Email is required' });
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'Please provide a valid email address' });
  }

  if (!password || typeof password !== 'string') {
    errors.push({ field: 'password', message: 'Password is required' });
  } else if (!PASSWORD_REGEX.test(password)) {
    errors.push({
      field: 'password',
      message:
        'Password must be at least 8 characters and contain uppercase, lowercase, and a number',
    });
  }

  return errors;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, email, password } = body;

    // Step 1: Validate inputs
    const validationErrors = validateRegisterInput({ name, email, password });
    if (validationErrors.length > 0) {
      return NextResponse.json(
        { success: false, message: 'Validation failed', errors: validationErrors },
        { status: 400 }
      );
    }

    await connectDB();

    // Step 2: Check email uniqueness
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: 'An account with this email already exists',
          errors: [{ field: 'email', message: 'Email is already registered' }],
        },
        { status: 409 }
      );
    }

    // Step 3: Create user (password hashed in pre-save hook)
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
    });

    // Step 4: Sign JWT — only include non-sensitive fields
    const token = signToken({ id: user._id.toString(), email: user.email });

    // Step 5: Set cookie and return response (never return password)
    const response = NextResponse.json(
      {
        success: true,
        message: 'Account created successfully',
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
      },
      { status: 201 }
    );

    return setAuthCookie(response, token);
  } catch (error) {
    console.error('[POST /api/auth/register] Error:', error.message);
    return NextResponse.json(
      { success: false, message: 'An error occurred while creating your account' },
      { status: 500 }
    );
  }
}
