import { NextResponse, type NextRequest } from 'next/server';
import {
  getClientIp,
  getRequestHost,
  getRequestLocation,
  getSecuritySnapshot,
  recordVisitorEvent,
} from '@/lib/security';

const BLOCKED_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>403 Access Temporarily Blocked</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#f5f5f7;color:#1d1d1f;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px}
    .card{max-width:440px;background:#fff;border:1px solid #e8e8ed;border-radius:20px;padding:32px;text-align:center}
    h1{font-size:20px;margin:0 0 8px}
    p{font-size:14px;color:#6e6e73;margin:0;line-height:1.5}
  </style>
</head>
<body>
  <div class="card">
    <h1>Access Temporarily Blocked (403)</h1>
    <p>Too many requests or spam activity detected from this IP address. Please try again later.</p>
  </div>
</body>
</html>`;

function forbiddenResponse(pathname: string) {
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Access temporarily blocked for this IP.' }, { status: 403 });
  }
  return new NextResponse(BLOCKED_HTML, {
    status: 403,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function isDocumentNavigation(request: NextRequest): boolean {
  if (request.method !== 'GET') {
    return false;
  }
  if (
    request.headers.get('next-router-prefetch') ||
    request.headers.get('purpose') === 'prefetch' ||
    request.headers.get('x-nextjs-data')
  ) {
    return false;
  }
  const dest = request.headers.get('sec-fetch-dest');
  if (dest) {
    return dest === 'document';
  }
  const accept = request.headers.get('accept') ?? '';
  return accept.includes('text/html');
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = getRequestHost(request.headers);
  const ip = getClientIp(request.headers);
  const userAgent = request.headers.get('user-agent') ?? '';
  const location = getRequestLocation(request.headers);

  let blockedIps = new Map<string, string>();
  try {
    const snapshot = await getSecuritySnapshot();
    blockedIps = snapshot.blockedIps;
  } catch {
    // Continue gracefully if DB security lookup transiently fails
  }

  // Enforce 20-minute IP blocks across the entire site and forms
  if (blockedIps.has(ip)) {
    void recordVisitorEvent({
      ip,
      host,
      method: request.method,
      path: pathname,
      eventType: 'blocked_request',
      statusCode: 403,
      userAgent,
      location,
    });
    return forbiddenResponse(pathname);
  }

  // Log /admin page visits cleanly (anyone typing /admin can reach the login gate unless IP-blocked)
  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/');
  if (isAdminPath) {
    if (isDocumentNavigation(request)) {
      void recordVisitorEvent({
        ip,
        host,
        method: request.method,
        path: pathname,
        eventType: 'admin_access',
        statusCode: 200,
        userAgent,
        location,
      });
    }
    return NextResponse.next();
  }

  // Skip internal admin polling/API GET noise from public visitor logs
  if (pathname.startsWith('/api/admin')) {
    return NextResponse.next();
  }

  // Log real public page visits
  if (isDocumentNavigation(request)) {
    void recordVisitorEvent({
      ip,
      host,
      method: request.method,
      path: pathname + (request.nextUrl.search || ''),
      eventType: 'page_visit',
      statusCode: 200,
      userAgent,
      location,
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/|api/media/).*)'],
};
