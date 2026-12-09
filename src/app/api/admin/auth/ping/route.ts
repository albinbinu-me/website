import { NextResponse } from 'next/server';
import { clearSessionCookie, getAdminSessionStatus, isSecureRequest } from '@/lib/auth';

export async function POST(request: Request) {
  const status = await getAdminSessionStatus({ touchActivity: true });
  if (!status.user) {
    const response = NextResponse.json(
      {
        ok: false,
        code: status.timedOut ? 'SESSION_IDLE_TIMEOUT' : 'UNAUTHORIZED',
      },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    );
    clearSessionCookie(response, isSecureRequest(request));
    return response;
  }

  return NextResponse.json(
    {
      ok: true,
      idleRemainingSeconds: status.idleRemainingSeconds,
    },
    { status: 200, headers: { 'Cache-Control': 'private, no-store' } },
  );
}
