import config from '@payload-config';
import { generatePageMetadata, NotFoundPage } from '@payloadcms/next/views';
import type { Metadata } from 'next';
import { importMap } from '../importMap.js';

interface NotFoundArgs {
  params: Promise<{
    segments: string[];
  }>;
  searchParams: Promise<{
    [key: string]: string | string[];
  }>;
}

export const generateMetadata = ({ params, searchParams }: NotFoundArgs): Promise<Metadata> =>
  generatePageMetadata({ config, params, searchParams });

export default function PayloadNotFound({ params, searchParams }: NotFoundArgs) {
  return NotFoundPage({ config, importMap, params, searchParams });
}
