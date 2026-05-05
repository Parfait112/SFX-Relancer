import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJwt } from './lib/auth';

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const token = request.cookies.get('auth-token')?.value;

  if (!token || (await verifyJwt(token)) === null) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const validateUrl = new URL('/api/auth/validate', request.url);
  const res = await fetch(validateUrl, {
    headers: { cookie: `auth-token=${token}` },
  });

  if (!res.ok) {
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('auth-token');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*'],
};
