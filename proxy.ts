import { auth } from '@/lib/auth/server';
import { NextResponse, type NextRequest } from 'next/server';

const accountMiddleware = auth.middleware({
  loginUrl: '/signin',
});

export default function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/account')) {
    return accountMiddleware(request);
  }

  const rawVisits = Number.parseInt(
    request.cookies.get('invoice_free_visits')?.value ?? '0',
    10,
  );
  const visits = Number.isSafeInteger(rawVisits) && rawVisits > 0 ? rawVisits : 0;
  const response = NextResponse.next();

  response.cookies.set('invoice_free_visits', String(Math.min(visits + 1, 3)), {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  return response;
}

export const config = {
  matcher: [
    '/account/:path*',
    '/invoice',
  ],
};