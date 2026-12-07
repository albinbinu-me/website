import { NextResponse } from 'next/server';
import { getCashfreeConfig } from '@/lib/cashfree';

export async function GET() {
  const cfg = getCashfreeConfig();
  return NextResponse.json({
    enabled: cfg.enabled,
    mode: cfg.mode,
  });
}
