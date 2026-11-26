import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { postgresAdapter } from '@payloadcms/db-postgres';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import { buildConfig } from 'payload';
import sharp from 'sharp';
import { Brands } from '@/collections/Brands';
import { Categories } from '@/collections/Categories';
import { Enquiries } from '@/collections/Enquiries';
import { Media } from '@/collections/Media';
import { Offers } from '@/collections/Offers';
import { Products } from '@/collections/Products';
import { Showrooms } from '@/collections/Showrooms';
import { Users } from '@/collections/Users';
import { SiteSettings } from '@/globals/SiteSettings';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Categories, Brands, Products, Offers, Showrooms, Enquiries],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || 'mall-of-decor-fallback-secret-change-me',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
    push: true,
  }),
  sharp,
});
