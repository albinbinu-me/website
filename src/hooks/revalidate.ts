import { revalidatePath } from 'next/cache';

export function revalidateStorefrontPaths(paths: string[]): void {
  try {
    for (const path of paths) {
      revalidatePath(path);
    }
  } catch {
    // Safe no-op when invoked outside Next.js server request context (e.g. CLI seed)
  }
}
