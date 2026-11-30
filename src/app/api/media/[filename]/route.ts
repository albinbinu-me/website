import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { dbQuery } from '@/lib/db';

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function buildImageResponse(body: Uint8Array, mime: string) {
  const headers: Record<string, string> = {
    'Content-Type': mime,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  };

  if (mime === 'image/svg+xml') {
    headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
  }

  return new NextResponse(new Uint8Array(body), {
    status: 200,
    headers,
  });
}

export async function GET(_request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const fallbackMime = MIME_BY_EXT[ext];
  if (!fallbackMime) {
    return NextResponse.json({ error: 'Unsupported media type' }, { status: 400 });
  }

  const safeName = path.basename(filename);

  try {
    const dbRes = await dbQuery<{ data: Buffer | null; mime_type: string }>(
      'SELECT data, mime_type FROM portal_media WHERE filename = $1 LIMIT 1',
      [safeName],
    );
    const row = dbRes.rows[0];
    if (row?.data) {
      return buildImageResponse(row.data, row.mime_type || fallbackMime);
    }
  } catch {
    // Fall through to optional local file lookup if database read fails
  }

  const safePath = path.resolve(process.cwd(), 'media', safeName);
  try {
    const fileBuffer = await fs.readFile(safePath);
    return buildImageResponse(fileBuffer, fallbackMime);
  } catch {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }
}
