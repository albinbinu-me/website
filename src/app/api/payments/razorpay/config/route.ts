import { NextResponse } from 'next/server';

export async function GET() {
  const keyId = process.env.RAZORPAY_KEY_ID ?? process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';
  const hasSecret = Boolean(process.env.RAZORPAY_KEY_SECRET);
  const enabled = Boolean(keyId && hasSecret);

  return NextResponse.json({
    enabled,
    keyId: enabled ? keyId : null,
  });
}
