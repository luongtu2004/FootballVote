import { NextResponse } from 'next/server';
import { validateCredentials, generateToken } from '@/lib/auth';
import type { ApiResponse, AuthToken } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Username and password are required' },
        { status: 400 }
      );
    }

    if (!validateCredentials(username, password)) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const token = await generateToken(username);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const response = NextResponse.json<ApiResponse<AuthToken>>(
      { success: true, data: { token, expiresAt } },
      { status: 200 }
    );

    // Set HTTP-only cookie for web pages
    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60, // 24 hours
      path: '/',
    });

    return response;
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
