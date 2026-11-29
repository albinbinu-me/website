import { NextResponse } from 'next/server';
import { clearSessionCookie, isSecureRequest } from '@/lib/auth';

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  clearSessionCookie(response, isSecureRequest(request));
  return response;
}
