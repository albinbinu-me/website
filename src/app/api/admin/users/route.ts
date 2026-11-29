import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortalRole } from '@/lib/auth';
import { hashPassword } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

const createUserSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8),
  role: z.enum(['admin', 'editor']),
});

const updateUserSchema = z.object({
  id: z.number().int().positive(),
  role: z.enum(['admin', 'editor']).optional(),
  password: z.string().min(8).optional(),
});

export async function POST(request: Request) {
  const user = await requirePortalRole(['admin']);
  if (!user) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  try {
    const parsed = createUserSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Valid name, email, role, and 8+ character password required.' },
        { status: 400 },
      );
    }

    const u = parsed.data;
    const res = await dbQuery<{ id: number; name: string; email: string; role: string }>(
      `INSERT INTO portal_users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [u.name, u.email.toLowerCase(), hashPassword(u.password), u.role],
    );

    return NextResponse.json({ user: res.rows[0] }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to create user.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const user = await requirePortalRole(['admin']);
  if (!user) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const parsed = updateUserSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid user update payload.' }, { status: 400 });
  }

  const d = parsed.data;
  if (d.role) {
    if (d.id === user.id && d.role !== 'admin') {
      return NextResponse.json({ error: 'Cannot demote your own admin account.' }, { status: 400 });
    }
    await dbQuery('UPDATE portal_users SET role = $1, updated_at = NOW() WHERE id = $2', [
      d.role,
      d.id,
    ]);
  }
  if (d.password) {
    await dbQuery('UPDATE portal_users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      hashPassword(d.password),
      d.id,
    ]);
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}

export async function DELETE(request: Request) {
  const user = await requirePortalRole(['admin']);
  if (!user) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Valid user id is required.' }, { status: 400 });
  }
  if (id === user.id) {
    return NextResponse.json(
      { error: 'Cannot delete your currently signed-in account.' },
      { status: 400 },
    );
  }

  await dbQuery('DELETE FROM portal_users WHERE id = $1', [id]);
  return NextResponse.json({ ok: true }, { status: 200 });
}
