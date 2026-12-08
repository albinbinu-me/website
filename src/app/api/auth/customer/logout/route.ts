import { NextResponse } from 'next/server';
import { clearCustomerSessionCookie, isSecureRequest } from '@/lib/auth';

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true });
  clearCustomerSessionCookie(response, isSecureRequest(request));
  return response;
}
