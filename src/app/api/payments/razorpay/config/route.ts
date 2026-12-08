import { NextResponse } from 'next/server';

export async function GET() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? '';
  const hasSecret = Boolean(process.env.RAZORPAY_KEY_SECRET?.trim());
  const enabled = Boolean(keyId && hasSecret);

  return NextResponse.json({
    enabled,
    keyId: enabled ? keyId : null,
  });
}
