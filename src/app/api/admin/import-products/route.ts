import { NextResponse } from 'next/server';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { requirePortalRole } from '@/lib/auth';
import { importProductsFromCsv } from '@/lib/csv-import';

export async function POST(request: Request) {
  try {
    const user = await requirePortalRole(['admin', 'editor']);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Missing CSV file.' }, { status: 400 });
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: 'CSV file exceeds 2 MB limit.' }, { status: 400 });
    }

    const csvText = await file.text();
    const summary = await importProductsFromCsv(csvText);

    revalidateStorefrontPaths(['/', '/products', '/offers', '/gallery']);
    return NextResponse.json(summary, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected CSV import error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
