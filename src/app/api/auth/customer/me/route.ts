import { NextResponse } from 'next/server';
import { getCustomerSession } from '@/lib/auth';
import { getFirebasePublicClientConfig } from '@/lib/firebase-server';

export async function GET() {
  const firebaseConfig = getFirebasePublicClientConfig();
  const customer = await getCustomerSession();
  return NextResponse.json({
    enabled: Boolean(firebaseConfig),
    firebaseConfig,
    customer,
  });
}
