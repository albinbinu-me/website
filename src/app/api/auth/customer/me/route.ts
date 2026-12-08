import { NextResponse } from 'next/server';
import { getCustomerSession } from '@/lib/auth';
import { getFirebaseServerConfig } from '@/lib/firebase-server';

export async function GET() {
  const { enabled } = getFirebaseServerConfig();
  const customer = await getCustomerSession();
  return NextResponse.json({ enabled, customer });
}
