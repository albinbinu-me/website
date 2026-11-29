import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortalRole } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

export async function POST(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body: unknown = await request.json();
  const parsed = passwordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'New password must be at least 8 characters.' },
      { status: 400 },
    );
  }

  const res = await dbQuery<{ password_hash: string }>(
    'SELECT password_hash FROM portal_users WHERE id = $1 LIMIT 1',
    [user.id],
  );
  const existing = res.rows[0];
  if (!existing || !verifyPassword(parsed.data.currentPassword, existing.password_hash)) {
    return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
  }

  await dbQuery('UPDATE portal_users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
    hashPassword(parsed.data.newPassword),
    user.id,
  ]);

  return NextResponse.json({ ok: true }, { status: 200 });
}
