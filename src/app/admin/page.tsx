import { AdminPortalClient } from '@/components/admin/AdminPortalClient';
import { getAdminSessionStatus } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const TIMED_OUT_NOTICE = 'Session locked after 10 minutes of inactivity. Please sign in again.';

export default async function AdminPage() {
  const status = await getAdminSessionStatus({ touchActivity: true });
  return (
    <AdminPortalClient
      initialUser={status.user}
      initialSessionNotice={status.timedOut ? TIMED_OUT_NOTICE : undefined}
    />
  );
}
