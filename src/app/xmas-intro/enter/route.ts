import { NextRequest, NextResponse } from 'next/server';
import { HOLIDAY_INTRO_COOKIE, HOLIDAY_INTRO_MAX_AGE } from '@/lib/holidayIntro';

export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/', request.url));

  // Also works when JavaScript in the intro has not loaded.
  response.cookies.set(HOLIDAY_INTRO_COOKIE, 'seen', {
    path: '/',
    maxAge: HOLIDAY_INTRO_MAX_AGE,
    sameSite: 'lax',
    secure: request.nextUrl.protocol === 'https:',
  });
  response.headers.set('Cache-Control', 'no-store');

  return response;
}
