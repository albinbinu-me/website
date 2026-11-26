import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload';

async function safeRevalidate(paths: string[], context: Record<string, unknown>) {
  if (context.disableRevalidate) {
    return;
  }
  try {
    const { revalidatePath } = await import('next/cache');
    for (const path of paths) {
      revalidatePath(path);
    }
  } catch {
    // Ignored when executed outside Next.js request/server lifecycle (e.g. CLI seed)
  }
}

export function createCollectionRevalidateHooks(
  basePaths: string[],
  detailPrefix?: string,
): {
  afterChange: CollectionAfterChangeHook;
  afterDelete: CollectionAfterDeleteHook;
} {
  const afterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
    const slug = typeof doc?.slug === 'string' ? doc.slug : undefined;
    const paths = detailPrefix && slug ? [...basePaths, `${detailPrefix}/${slug}`] : basePaths;
    await safeRevalidate(paths, req.context);
    return doc;
  };

  const afterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
    const slug = typeof doc?.slug === 'string' ? doc.slug : undefined;
    const paths = detailPrefix && slug ? [...basePaths, `${detailPrefix}/${slug}`] : basePaths;
    await safeRevalidate(paths, req.context);
    return doc;
  };

  return { afterChange, afterDelete };
}

export const siteSettingsRevalidateHook: GlobalAfterChangeHook = async ({ doc, req }) => {
  await safeRevalidate(['/', '/about', '/contact'], req.context);
  return doc;
};
