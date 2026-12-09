import { NextResponse } from 'next/server';
import { clearSessionCookie, getAdminSessionStatus, isSecureRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const isPoll = url.searchParams.get('poll') === '1';
  const status = await getAdminSessionStatus({ touchActivity: !isPoll });

  if (!status.user) {
    const response = NextResponse.json(
      {
        user: null,
        code: status.timedOut ? 'SESSION_IDLE_TIMEOUT' : 'UNAUTHORIZED',
      },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    );
    if (status.timedOut) {
      clearSessionCookie(response, isSecureRequest(request));
    }
    return response;
  }

  return NextResponse.json(
    {
      user: status.user,
      idleRemainingSeconds: status.idleRemainingSeconds,
    },
    { status: 200, headers: { 'Cache-Control': 'private, no-store' } },
  );
}
