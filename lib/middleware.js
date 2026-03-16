import { NextResponse } from 'next/server';
import { getUserFromRequest } from './auth';

/**
 * Higher-order function that wraps an API route handler with authentication.
 * Extracts and verifies the JWT from cookies.
 * On failure: returns 401 JSON { success: false, message: 'Unauthorized' }
 * On success: attaches decoded user to request.user, calls handler
 */
export function withAuth(handler) {
  return async function (request, context) {
    try {
      const user = getUserFromRequest(request);

      if (!user) {
        return NextResponse.json(
          { success: false, message: 'Unauthorized. Please log in to continue.' },
          { status: 401 }
        );
      }

      // Attach user to request object
      request.user = user;

      return handler(request, context);
    } catch (error) {
      console.error('[withAuth] Error:', error.message);
      return NextResponse.json(
        { success: false, message: 'Unauthorized. Please log in to continue.' },
        { status: 401 }
      );
    }
  };
}
