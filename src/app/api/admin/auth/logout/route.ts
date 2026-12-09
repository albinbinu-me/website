import { NextResponse } from 'next/server';
import {
  clearSessionCookie,
  getSessionUser,
  isSecureRequest,
  revokeAllAdminSessionsForUser,
  revokeCurrentAdminSession,
} from '@/lib/auth';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { allDevices?: boolean };
  if (body.allDevices) {
    const user = await getSessionUser({ touchActivity: false });
    if (user) {
      await revokeAllAdminSessionsForUser(user.id);
    }
  } else {
    await revokeCurrentAdminSession();
  }

  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: { 'Cache-Control': 'private, no-store' } },
  );
  clearSessionCookie(response, isSecureRequest(request));
  return response;
}
