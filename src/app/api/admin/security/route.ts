import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';
import {
  allowAdminIp,
  blockIpForMinutes,
  getClientIp,
  normalizeIp,
  removeAllowedAdminIp,
  unblockIp,
} from '@/lib/security';

const securityActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('block_ip'),
    ip: z.string().trim().min(3).max(64),
    minutes: z.number().int().min(1).max(1440).optional().default(20),
    reason: z.string().trim().max(200).optional().default('Blocked by admin (spam/abuse)'),
  }),
  z.object({
    action: z.literal('unblock_ip'),
    ip: z.string().trim().min(3).max(64),
  }),
  z.object({
    action: z.literal('allow_ip'),
    ip: z.string().trim().min(3).max(64),
    label: z.string().trim().max(100).optional().default('Trusted admin IP'),
  }),
  z.object({
    action: z.literal('remove_allowed_ip'),
    ip: z.string().trim().min(3).max(64),
  }),
  z.object({
    action: z.literal('clear_logs'),
  }),
]);

export async function POST(request: Request) {
  const user = await requirePortalRole(['admin']);
  if (!user) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = securityActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid security action payload.' }, { status: 400 });
    }

    const currentIp = getClientIp(request.headers);
    const data = parsed.data;

    if (data.action === 'block_ip') {
      const targetIp = normalizeIp(data.ip);
      if (targetIp === currentIp) {
        return NextResponse.json(
          { error: 'Cannot block your own current IP address.' },
          { status: 400 },
        );
      }
      const blocked = await blockIpForMinutes(targetIp, data.minutes, data.reason, user.email);
      return NextResponse.json({ ok: true, blocked }, { status: 200 });
    }

    if (data.action === 'unblock_ip') {
      await unblockIp(data.ip);
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    if (data.action === 'allow_ip') {
      const allowed = await allowAdminIp(data.ip, data.label);
      return NextResponse.json({ ok: true, allowed }, { status: 200 });
    }

    if (data.action === 'remove_allowed_ip') {
      await removeAllowedAdminIp(data.ip);
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    await dbQuery('DELETE FROM portal_visitor_logs');
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Failed to update security controls.' }, { status: 500 });
  }
}
