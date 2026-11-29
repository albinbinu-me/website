import { AdminPortalClient } from '@/components/admin/AdminPortalClient';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  return <AdminPortalClient initialUser={user} />;
}
