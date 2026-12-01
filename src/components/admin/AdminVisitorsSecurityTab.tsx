'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Ban, ShieldAlert, Trash2 } from 'lucide-react';
import type { BlockedIpDto, SecurityMetaDto, VisitorLogDto } from '@/components/admin/admin-types';
import { content } from '@/content/site';

interface AdminVisitorsSecurityTabProps {
  logs: VisitorLogDto[];
  blockedIps: BlockedIpDto[];
  securityMeta: SecurityMetaDto | null;
  onRefresh: () => Promise<void>;
}

type LogFilter = 'all' | 'page_visit' | 'admin_access' | 'enquiry_request' | 'blocked_request';

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getEventLabel(eventType: string): string {
  switch (eventType) {
    case 'admin_access':
      return content.adminPortal.visitors.eventAdminAccess;
    case 'enquiry_request':
      return content.adminPortal.visitors.eventEnquiry;
    case 'blocked_request':
      return content.adminPortal.visitors.eventBlockedIp;
    default:
      return content.adminPortal.visitors.eventVisit;
  }
}

export function AdminVisitorsSecurityTab({
  logs,
  blockedIps,
  securityMeta,
  onRefresh,
}: AdminVisitorsSecurityTabProps) {
  const [filter, setFilter] = useState<LogFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [blockIpInput, setBlockIpInput] = useState('');
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const blockedIpSet = useMemo(() => new Set(blockedIps.map((b) => b.ip)), [blockedIps]);

  const ipHitCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of logs) {
      map.set(log.ip, (map.get(log.ip) ?? 0) + 1);
    }
    return map;
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (filter !== 'all' && log.event_type !== filter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        log.ip.toLowerCase().includes(q) ||
        log.path.toLowerCase().includes(q) ||
        log.location.toLowerCase().includes(q)
      );
    });
  }, [logs, filter, searchQuery]);

  const adminVisitCount = useMemo(
    () => logs.filter((l) => l.event_type === 'admin_access').length,
    [logs],
  );
  const enquiryReqCount = useMemo(
    () => logs.filter((l) => l.event_type === 'enquiry_request').length,
    [logs],
  );

  async function runSecurityAction(payload: Record<string, unknown>, key: string) {
    setBusyKey(key);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || content.adminPortal.common.genericError);
        return;
      }
      setNotice(content.adminPortal.common.savedSuccess);
      await onRefresh();
    } catch {
      setErrorMsg(content.adminPortal.common.genericError);
    } finally {
      setBusyKey(null);
    }
  }

  async function handleBlockSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!blockIpInput.trim()) {
      return;
    }
    await runSecurityAction(
      {
        action: 'block_ip',
        ip: blockIpInput.trim(),
        minutes: 20,
        reason: blockReasonInput.trim() || 'Blocked by admin (20 mins)',
      },
      'block-form',
    );
    setBlockIpInput('');
    setBlockReasonInput('');
  }

  const currentIpDisplay = securityMeta?.currentIp || '127.0.0.1';
  const currentIpSummary = `${content.adminPortal.visitors.currentIpLabel}: ${currentIpDisplay}`;

  const filterTabs: Array<{ id: LogFilter; label: string }> = [
    { id: 'all', label: content.adminPortal.visitors.filterAll },
    { id: 'page_visit', label: content.adminPortal.visitors.filterVisits },
    { id: 'enquiry_request', label: content.adminPortal.visitors.filterEnquiries },
    { id: 'admin_access', label: content.adminPortal.visitors.filterAdminVisits },
    { id: 'blocked_request', label: content.adminPortal.visitors.filterBlockedHits },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#1d1d1f]">
          {content.adminPortal.visitors.heading}
        </h2>
        <p className="mt-1 text-xs text-[#6e6e73]">{content.adminPortal.visitors.subtitle}</p>
      </div>

      {notice ? (
        <div className="rounded-2xl border border-[#15803d]/20 bg-[#15803d]/5 px-4 py-2.5 text-xs font-medium text-[#15803d]">
          {notice}
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
          <p className="text-xs font-medium text-[#6e6e73]">
            {content.adminPortal.visitors.statTotalLogs}
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#1d1d1f]">{logs.length}</p>
        </div>
        <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
          <p className="text-xs font-medium text-[#6e6e73]">
            {content.adminPortal.visitors.statEnquiryRequests}
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#9a7b16]">{enquiryReqCount}</p>
        </div>
        <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
          <p className="text-xs font-medium text-[#6e6e73]">
            {content.adminPortal.visitors.statAdminVisits}
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#1d1d1f]">{adminVisitCount}</p>
        </div>
        <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
          <p className="text-xs font-medium text-[#6e6e73]">
            {content.adminPortal.visitors.statActiveBlocks}
          </p>
          <p className="mt-2 text-2xl font-semibold text-red-600">{blockedIps.length}</p>
        </div>
      </div>

      {/* Active 20-Minute Blocked IPs */}
      <section className="rounded-3xl border border-[#e8e8ed] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1d1d1f]">
            <ShieldAlert className="h-4 w-4 text-red-600" aria-hidden="true" />
            <span>{content.adminPortal.visitors.blockedIpsHeading}</span>
          </h3>
          <span className="font-mono text-xs text-[#6e6e73]">{currentIpSummary}</span>
        </div>

        <form onSubmit={handleBlockSubmit} className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            required
            value={blockIpInput}
            onChange={(e) => setBlockIpInput(e.target.value)}
            placeholder={content.adminPortal.visitors.blockIpPlaceholder}
            className="h-9 min-w-[180px] flex-1 rounded-xl border border-[#d2d2d7] px-3 text-xs focus:border-[#1d1d1f] focus:outline-none"
          />
          <input
            type="text"
            value={blockReasonInput}
            onChange={(e) => setBlockReasonInput(e.target.value)}
            placeholder={content.adminPortal.visitors.blockReasonPlaceholder}
            className="h-9 min-w-[200px] flex-1 rounded-xl border border-[#d2d2d7] px-3 text-xs focus:border-[#1d1d1f] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busyKey !== null}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
          >
            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.adminPortal.visitors.blockFor20mBtn}</span>
          </button>
        </form>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {blockedIps.length === 0 ? (
            <p className="text-xs text-[#6e6e73] sm:col-span-2 lg:col-span-3">
              {content.adminPortal.visitors.noBlockedIps}
            </p>
          ) : (
            blockedIps.map((entry) => {
              const untilText = `${content.adminPortal.visitors.expiresPrefix} ${formatShortDate(entry.blocked_until)}`;
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50/50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold text-red-700">{entry.ip}</p>
                    <p className="text-[11px] text-[#6e6e73]">
                      {entry.reason || content.adminPortal.visitors.blockedBadge}
                    </p>
                    <p className="text-[11px] text-[#6e6e73]">{untilText}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      void runSecurityAction(
                        { action: 'unblock_ip', ip: entry.ip },
                        `unblock-${entry.id}`,
                      )
                    }
                    className="rounded-full border border-[#d2d2d7] bg-white px-3 py-1 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
                  >
                    {content.adminPortal.visitors.unblockBtn}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Live Visitor & Request Logs */}
      <section className="rounded-3xl border border-[#e8e8ed] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#1d1d1f]">
            {content.adminPortal.visitors.logsHeading}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={content.adminPortal.visitors.searchLogsPlaceholder}
              className="h-9 w-56 rounded-full border border-[#d2d2d7] px-3.5 text-xs focus:border-[#1d1d1f] focus:outline-none"
            />
            {logs.length > 0 ? (
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void runSecurityAction({ action: 'clear_logs' }, 'clear-logs')}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#d2d2d7] bg-white px-3.5 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{content.adminPortal.visitors.clearLogsBtn}</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {filterTabs.map((item) => {
            const selected = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selected
                    ? 'bg-[#1d1d1f] text-white'
                    : 'bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-2">
          {filteredLogs.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#6e6e73]">
              {content.adminPortal.visitors.noLogs}
            </p>
          ) : (
            filteredLogs.map((log) => {
              const isBlocked = blockedIpSet.has(log.ip);
              const hitsCount = ipHitCounts.get(log.ip) ?? 1;
              const hitsBadge = `${hitsCount} ${content.adminPortal.visitors.hitsSuffix}`;
              const ipMeta = log.location ? `${log.ip} · ${log.location}` : log.ip;
              const routeSummary = `${log.method} ${log.path}`;
              const eventText = `${getEventLabel(log.event_type)} (${log.status_code})`;
              const timeText = formatShortDate(log.created_at);
              const metaSummary = log.user_agent
                ? `${timeText} · ${log.host} · ${log.user_agent}`
                : `${timeText} · ${log.host}`;
              const isDanger = log.event_type === 'blocked_request' || log.status_code >= 400;

              return (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8e8ed] px-4 py-3 text-xs"
                >
                  <div className="min-w-[220px] flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-[#1d1d1f]">{ipMeta}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isDanger
                            ? 'bg-red-50 text-red-700'
                            : log.event_type === 'enquiry_request'
                              ? 'bg-[#9a7b16]/10 text-[#9a7b16]'
                              : 'bg-[#f5f5f7] text-[#1d1d1f]'
                        }`}
                      >
                        {eventText}
                      </span>
                      <span className="rounded-full bg-[#f5f5f7] px-2 py-0.5 text-[11px] text-[#6e6e73]">
                        {hitsBadge}
                      </span>
                    </div>
                    <p className="truncate font-medium text-[#1d1d1f]">{routeSummary}</p>
                    <p className="truncate text-[11px] text-[#6e6e73]">{metaSummary}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {isBlocked ? (
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          void runSecurityAction(
                            { action: 'unblock_ip', ip: log.ip },
                            `log-unblock-${log.id}`,
                          )
                        }
                        className="rounded-full border border-[#d2d2d7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
                      >
                        {content.adminPortal.visitors.unblockBtn}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyKey !== null || log.ip === currentIpDisplay}
                        onClick={() =>
                          void runSecurityAction(
                            {
                              action: 'block_ip',
                              ip: log.ip,
                              minutes: 20,
                              reason: `Blocked for 20 mins (${log.path})`,
                            },
                            `log-block-${log.id}`,
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                      >
                        <Ban className="h-3 w-3" aria-hidden="true" />
                        <span>{content.adminPortal.visitors.blockThisIpBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
