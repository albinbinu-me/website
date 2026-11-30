import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

const ALLOWED_EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const altRaw = formData.get('alt');
    const alt =
      typeof altRaw === 'string' && altRaw.trim().length > 0
        ? altRaw.trim()
        : 'Mall of Decor image';

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file is required.' }, { status: 400 });
    }

    const ext = ALLOWED_EXTENSIONS[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Only PNG, JPG, WebP, or SVG images are supported.' },
        { status: 400 },
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be smaller than 4 MB.' }, { status: 400 });
    }

    const baseName = path
      .basename(file.name, path.extname(file.name))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);

    const filename = `${baseName || 'decor'}-${randomUUID().slice(0, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = `/api/media/${filename}`;

    const inserted = await dbQuery<{ id: number }>(
      `INSERT INTO portal_media (filename, mime_type, size_bytes, url, alt, data)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [filename, file.type, buffer.length, url, alt, buffer],
    );

    return NextResponse.json({ id: inserted.rows[0]?.id, filename, url, alt }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to upload image.' }, { status: 500 });
  }
}
