import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { signToken, setAuthCookie } from '@/lib/auth';

// Generic error message prevents user enumeration
const INVALID_CREDENTIALS_MSG = 'Invalid email or password';

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // Step 1: Basic validation
    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: INVALID_CREDENTIALS_MSG },
        { status: 401 }
      );
    }

    if (typeof email !== 'string' || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, message: INVALID_CREDENTIALS_MSG },
        { status: 401 }
      );
    }

    await connectDB();

    // Step 2: Find user by email — include password field (excluded by default)
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    // Step 3: Use same generic message for not-found and wrong-password (prevents enumeration)
    if (!user) {
      return NextResponse.json(
        { success: false, message: INVALID_CREDENTIALS_MSG },
        { status: 401 }
      );
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, message: INVALID_CREDENTIALS_MSG },
        { status: 401 }
      );
    }

    // Step 4: Sign JWT — only include non-sensitive fields
    const token = signToken({ id: user._id.toString(), email: user.email });

    // Step 5: Set cookie and return response (never return password)
    const response = NextResponse.json(
      {
        success: true,
        message: 'Login successful',
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
      },
      { status: 200 }
    );

    return setAuthCookie(response, token);
  } catch (error) {
    console.error('[POST /api/auth/login] Error:', error.message);
    return NextResponse.json(
      { success: false, message: 'An error occurred during login' },
      { status: 500 }
    );
  }
}
