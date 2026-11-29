import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { type CsvImportSummary } from '@/lib/csv-template';
import { dbQuery } from '@/lib/db';

export type { CsvImportSummary };

const csvRowSchema = z.object({
  name: z.string().trim().min(2),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  categorySlug: z.string().trim().min(1),
  subCategory: z.string().trim().optional(),
  brandName: z.string().trim().optional(),
  shortDescription: z.string().trim().min(5),
  description: z.string().trim().optional(),
  price: z.string().trim().optional(),
  mrp: z.string().trim().optional(),
  featured: z.string().trim().optional(),
  status: z.enum(['available', 'sold_out']).optional(),
  specs: z.string().trim().optional(),
  imageFilename: z.string().trim().optional(),
});

export function parseCsvRecords(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  const normalized = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i];
    const nextChar = normalized[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentCell += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      currentRow.push(currentCell);
      currentCell = '';
      continue;
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i += 1;
      }
      currentRow.push(currentCell);
      if (currentRow.some((cell) => cell.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
      continue;
    }

    currentCell += char;
  }

  currentRow.push(currentCell);
  if (currentRow.some((cell) => cell.trim().length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseOptionalNumber(raw: string | undefined): number | null {
  if (!raw || raw.trim().length === 0) {
    return null;
  }
  const num = Number(raw.replace(/,/g, ''));
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : null;
}

function parseSpecsString(raw: string | undefined): Array<{ label: string; value: string }> {
  if (!raw || raw.trim().length === 0) {
    return [];
  }
  return raw
    .split('|')
    .map((pair) => {
      const idx = pair.indexOf(':');
      if (idx === -1) {
        return null;
      }
      const label = pair.slice(0, idx).trim();
      const value = pair.slice(idx + 1).trim();
      if (!label || !value) {
        return null;
      }
      return { label, value };
    })
    .filter((item): item is { label: string; value: string } => item !== null);
}

function resolveProductImageUrl(
  imageFilename: string | undefined,
  mediaMap: Map<string, string>,
): string | null {
  if (!imageFilename || imageFilename.trim().length === 0) {
    return null;
  }
  const clean = path.basename(imageFilename.trim());
  const uploadedUrl = mediaMap.get(clean.toLowerCase());
  if (uploadedUrl) {
    return uploadedUrl;
  }

  const publicProductPath = path.resolve(process.cwd(), 'public', 'images', 'products', clean);
  if (fs.existsSync(publicProductPath)) {
    return `/images/products/${clean}`;
  }
  return null;
}

export async function importProductsFromCsv(csvText: string): Promise<CsvImportSummary> {
  const table = parseCsvRecords(csvText);
  if (table.length < 2) {
    return {
      created: 0,
      updated: 0,
      errors: [{ row: 1, message: 'CSV must include a header row and at least one product row.' }],
    };
  }

  const headers = (table[0] ?? []).map((h) => h.trim());
  const summary: CsvImportSummary = { created: 0, updated: 0, errors: [] };

  const [catRes, brandRes, mediaRes] = await Promise.all([
    dbQuery<{ slug: string }>('SELECT slug FROM portal_categories'),
    dbQuery<{ name: string }>('SELECT name FROM portal_brands'),
    dbQuery<{ filename: string; url: string }>('SELECT filename, url FROM portal_media'),
  ]);

  const categorySlugs = new Set(catRes.rows.map((r) => r.slug));
  const brandNames = new Set(brandRes.rows.map((r) => r.name.toLowerCase()));
  const mediaByFilename = new Map(mediaRes.rows.map((r) => [r.filename.toLowerCase(), r.url]));

  for (let rowIndex = 1; rowIndex < table.length; rowIndex += 1) {
    const cells = table[rowIndex] ?? [];
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = cells[idx] ?? '';
    });

    const parsed = csvRowSchema.safeParse({
      ...record,
      status: record.status === 'sold_out' ? 'sold_out' : 'available',
    });

    if (!parsed.success) {
      summary.errors.push({
        row: rowIndex + 1,
        message: parsed.error.issues
          .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
          .join('; '),
      });
      continue;
    }

    const row = parsed.data;
    if (!categorySlugs.has(row.categorySlug)) {
      summary.errors.push({
        row: rowIndex + 1,
        message: `Unknown categorySlug "${row.categorySlug}". Create the category first.`,
      });
      continue;
    }

    const brandName = row.brandName?.trim() || '';
    if (brandName && !brandNames.has(brandName.toLowerCase())) {
      await dbQuery(
        'INSERT INTO portal_brands (name, slug, tagline, image_url, sort_order) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (slug) DO NOTHING',
        [brandName, slugifyText(brandName), '', '', brandNames.size + 1],
      );
      brandNames.add(brandName.toLowerCase());
    }

    const imageUrl = resolveProductImageUrl(row.imageFilename, mediaByFilename);
    const imagesJson = imageUrl ? [{ url: imageUrl, alt: row.name }] : [];
    const specsJson = parseSpecsString(row.specs);
    const price = parseOptionalNumber(row.price);
    const mrp = parseOptionalNumber(row.mrp);
    const featured = row.featured?.toLowerCase() === 'true';
    const status = row.status ?? 'available';

    const existing = await dbQuery<{ id: number }>(
      'SELECT id FROM portal_products WHERE slug = $1 LIMIT 1',
      [row.slug],
    );

    if (existing.rows[0]) {
      await dbQuery(
        `UPDATE portal_products
         SET name = $1,
             category_slug = $2,
             sub_category = $3,
             brand_name = $4,
             images_json = CASE WHEN jsonb_array_length($5::jsonb) > 0 THEN $5::jsonb ELSE images_json END,
             short_description = $6,
             description = $7,
             specs_json = $8::jsonb,
             price = $9,
             mrp = $10,
             featured = $11,
             status = $12,
             updated_at = NOW()
         WHERE id = $13`,
        [
          row.name,
          row.categorySlug,
          row.subCategory?.trim() || '',
          brandName,
          JSON.stringify(imagesJson),
          row.shortDescription,
          row.description || row.shortDescription,
          JSON.stringify(specsJson),
          price,
          mrp,
          featured,
          status,
          existing.rows[0].id,
        ],
      );
      summary.updated += 1;
    } else {
      await dbQuery(
        `INSERT INTO portal_products
           (name, slug, category_slug, sub_category, brand_name, images_json, short_description, description, specs_json, price, mrp, featured, status)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9::jsonb, $10, $11, $12, $13)`,
        [
          row.name,
          row.slug,
          row.categorySlug,
          row.subCategory?.trim() || '',
          brandName,
          JSON.stringify(imagesJson),
          row.shortDescription,
          row.description || row.shortDescription,
          JSON.stringify(specsJson),
          price,
          mrp,
          featured,
          status,
        ],
      );
      summary.created += 1;
    }
  }

  return summary;
}
