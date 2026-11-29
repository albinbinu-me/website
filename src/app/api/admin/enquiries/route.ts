import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

const statusSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(['new', 'contacted', 'closed']),
});

export async function PATCH(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = statusSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status payload.' }, { status: 400 });
  }

  await dbQuery('UPDATE portal_enquiries SET status = $1 WHERE id = $2', [
    parsed.data.status,
    parsed.data.id,
  ]);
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
    return NextResponse.json({ error: 'Valid enquiry id is required.' }, { status: 400 });
  }

  await dbQuery('DELETE FROM portal_enquiries WHERE id = $1', [id]);
  return NextResponse.json({ ok: true }, { status: 200 });
}
