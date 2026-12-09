import { revalidatePath } from 'next/cache';
import { invalidateAdminCache } from '@/lib/admin-cache';

export function revalidateStorefrontPaths(paths: string[]): void {
  invalidateAdminCache();
  try {
    for (const path of paths) {
      revalidatePath(path);
    }
  } catch {
    // Safe no-op when invoked outside Next.js server request context (e.g. CLI seed)
  }
}
