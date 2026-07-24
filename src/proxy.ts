import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || 'football-vote-super-secret-key-2025'
);

const PROTECTED_ROUTES = ['/admin'];
const PROTECTED_API_ROUTES = ['/api/admin'];

async function proxyHandler(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if this is a protected page route (exclude /admin/login)
  const isProtectedPage = PROTECTED_ROUTES.some(
    (route) => pathname.startsWith(route) && pathname !== '/admin/login'
  );

  // Check if this is a protected API route
  const isProtectedApi = PROTECTED_API_ROUTES.some((route) => pathname.startsWith(route));

  if (!isProtectedPage && !isProtectedApi) {
    return NextResponse.next();
  }

  // Get token from cookie (for pages) or Authorization header (for APIs)
  const cookieToken = request.cookies.get('auth_token')?.value;
  const authHeader = request.headers.get('Authorization');
  const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
  const token = cookieToken || headerToken;

  if (!token) {
    if (isProtectedApi) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const loginUrl = new URL('/admin/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    await jwtVerify(token, SECRET_KEY);
    return NextResponse.next();
  } catch {
    if (isProtectedApi) {
      return NextResponse.json({ success: false, error: 'Token expired or invalid' }, { status: 401 });
    }
    const loginUrl = new URL('/admin/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete('auth_token');
    return response;
  }
}

export default proxyHandler;

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
  ],
};
