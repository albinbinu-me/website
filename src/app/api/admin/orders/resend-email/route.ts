import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortalRole } from '@/lib/auth';
import { resendOrderReceiptEmail } from '@/lib/orders';

const adminResendSchema = z.object({
  orderNumber: z.string().trim().min(3),
  email: z.string().trim().email().max(160).optional(),
});

export async function POST(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = adminResendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Order number is required.' }, { status: 400 });
    }

    const result = await resendOrderReceiptEmail({
      orderNumber: parsed.data.orderNumber,
      overrideEmail: parsed.data.email,
    });

    if (!result.found) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }
    if (!result.recipientEmail) {
      return NextResponse.json(
        { error: 'This order does not have a customer email address.' },
        { status: 400 },
      );
    }
    if (!result.customerSent) {
      const errorMsg =
        result.customerError === 'sandbox_domain'
          ? 'Blocked by Resend onboarding@resend.dev test sender — verify your domain in Resend first.'
          : 'Resend failed to deliver receipt email.';
      return NextResponse.json(
        { error: errorMsg, showroomSent: result.showroomSent },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true, recipientEmail: result.recipientEmail });
  } catch {
    return NextResponse.json({ error: 'Unable to resend receipt email.' }, { status: 500 });
  }
}
