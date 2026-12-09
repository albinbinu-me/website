import { NextResponse } from 'next/server';
import { clearCustomerSessionCookie, getCustomerSession, isSecureRequest } from '@/lib/auth';
import { recordCustomerActivity } from '@/lib/customer-activity';

export async function POST(request: Request) {
  const customer = await getCustomerSession();
  if (customer) {
    await recordCustomerActivity({
      customerId: customer.id,
      eventType: 'logout',
      request,
    });
  }

  const response = NextResponse.json({ ok: true });
  clearCustomerSessionCookie(response, isSecureRequest(request));
  return response;
}
