import type { Payload } from 'payload';
import { z } from 'zod';

const csvRowSchema = z.object({
  name: z.string().trim().min(2),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  categorySlug: z.string().trim().min(1),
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

export interface CsvImportSummary {
  created: number;
  updated: number;
  errors: Array<{ row: number; message: string }>;
}

export const SAMPLE_PRODUCT_CSV = [
  'name,slug,categorySlug,brandName,shortDescription,description,price,mrp,featured,status,specs,imageFilename',
  '"Solar Quartz Leaf Wall Clock","solar-quartz-leaf-wall-clock","clocks","Solar Quartz","Brushed gold concentric metal rings with teak-tone leaf accents.","Architectural silent sweep wall clock for living and dining rooms.",3490,4290,true,available,"Movement:Solar Quartz Silent|Material:Metal & Wood","clock-solar-leaf.jpg"',
  '"White & Gold Meditating Buddha","white-gold-meditating-buddha","buddha","Serene Studio","Satin white and gold-trimmed meditating Buddha sculpture.","Fine resin sculpture suited for entryways and living niches.",,,true,available,"Finish:Satin White & Gold|Material:Polyresin","buddha-white-gold.jpg"',
].join('\n');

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

function parseOptionalNumber(raw: string | undefined): number | undefined {
  if (!raw || raw.trim().length === 0) {
    return undefined;
  }
  const num = Number(raw.replace(/,/g, ''));
  return Number.isFinite(num) && num >= 0 ? num : undefined;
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

export async function importProductsFromCsv(
  payload: Payload,
  csvText: string,
): Promise<CsvImportSummary> {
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

  const categoriesRes = await payload.find({ collection: 'categories', limit: 200 });
  const categoryBySlug = new Map<string, number | string>();
  for (const cat of categoriesRes.docs) {
    if (typeof cat.slug === 'string') {
      categoryBySlug.set(cat.slug, cat.id);
    }
  }

  const brandsRes = await payload.find({ collection: 'brands', limit: 200 });
  const brandByName = new Map<string, number | string>();
  for (const brand of brandsRes.docs) {
    if (typeof brand.name === 'string') {
      brandByName.set(brand.name.toLowerCase(), brand.id);
    }
  }

  const mediaRes = await payload.find({ collection: 'media', limit: 500 });
  const mediaByFilename = new Map<string, number | string>();
  for (const media of mediaRes.docs) {
    if (typeof media.filename === 'string') {
      mediaByFilename.set(media.filename.toLowerCase(), media.id);
    }
  }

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
    const categoryId = categoryBySlug.get(row.categorySlug);
    if (!categoryId) {
      summary.errors.push({
        row: rowIndex + 1,
        message: `Unknown categorySlug "${row.categorySlug}". Create the category first.`,
      });
      continue;
    }

    let brandId: number | string | undefined;
    if (row.brandName && row.brandName.length > 0) {
      const key = row.brandName.toLowerCase();
      brandId = brandByName.get(key);
      if (!brandId) {
        const createdBrand = await payload.create({
          collection: 'brands',
          data: {
            name: row.brandName,
            slug: slugifyText(row.brandName),
            order: brandByName.size + 1,
          },
        });
        brandId = createdBrand.id;
        brandByName.set(key, brandId);
      }
    }

    const images: Array<{ image: number | string }> = [];
    if (row.imageFilename && row.imageFilename.length > 0) {
      const matchedMediaId = mediaByFilename.get(row.imageFilename.toLowerCase());
      if (matchedMediaId) {
        images.push({ image: matchedMediaId });
      }
    }

    const data = {
      name: row.name,
      slug: row.slug,
      category: categoryId,
      ...(brandId ? { brand: brandId } : {}),
      ...(images.length > 0 ? { images } : {}),
      shortDescription: row.shortDescription,
      description: row.description || row.shortDescription,
      specs: parseSpecsString(row.specs),
      price: parseOptionalNumber(row.price),
      mrp: parseOptionalNumber(row.mrp),
      featured: row.featured?.toLowerCase() === 'true',
      status: row.status ?? 'available',
    };

    const existing = await payload.find({
      collection: 'products',
      where: { slug: { equals: row.slug } },
      limit: 1,
    });

    if (existing.docs[0]) {
      await payload.update({
        collection: 'products',
        id: existing.docs[0].id,
        data,
      });
      summary.updated += 1;
    } else {
      await payload.create({
        collection: 'products',
        data,
      });
      summary.created += 1;
    }
  }

  return summary;
}
