'use client';

import { useState, type FormEvent } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { AdminImageUploadField } from '@/components/admin/AdminImageUploadField';
import type {
  EnquiryRowDto,
  HeroSlideDto,
  PortalUserDto,
  ShowroomRowDto,
} from '@/components/admin/admin-types';
import { content } from '@/content/site';

export function AdminShowroomTab({
  showroom,
  heroSlides,
  onRefresh,
}: {
  showroom: ShowroomRowDto | null;
  heroSlides: HeroSlideDto[];
  onRefresh: () => Promise<void>;
}) {
  const [name, setName] = useState(showroom?.name ?? content.brand.name);
  const [address, setAddress] = useState(showroom?.address ?? content.contact.addressLine1);
  const [phone, setPhone] = useState(showroom?.phone ?? content.contact.phoneDisplay);
  const [whatsappDigits, setWhatsappDigits] = useState(
    showroom?.whatsapp_digits ?? content.contact.whatsappDigits,
  );
  const [hours, setHours] = useState(showroom?.hours ?? content.contact.hoursValue);
  const [mapLink, setMapLink] = useState(showroom?.map_link ?? content.contact.mapUrl);
  const [slides, setSlides] = useState<HeroSlideDto[]>(
    heroSlides.length > 0 ? heroSlides : [...content.hero.slides],
  );
  const [savingShowroom, setSavingShowroom] = useState(false);
  const [savingHero, setSavingHero] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function saveShowroom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingShowroom(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/showrooms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, address, phone, whatsappDigits, hours, mapLink }),
      });
      if (res.ok) {
        setNotice(content.adminPortal.common.savedSuccess);
        await onRefresh();
      }
    } finally {
      setSavingShowroom(false);
    }
  }

  async function saveHero(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingHero(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/site-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heroSlides: slides }),
      });
      if (res.ok) {
        setNotice(content.adminPortal.common.savedSuccess);
        await onRefresh();
      }
    } finally {
      setSavingHero(false);
    }
  }

  return (
    <div className="space-y-8">
      {notice ? (
        <p className="rounded-xl border border-[#d2d2d7] bg-white px-4 py-2.5 text-xs font-semibold text-[#15803d]">
          {notice}
        </p>
      ) : null}

      <form
        onSubmit={saveShowroom}
        className="space-y-4 rounded-3xl border border-[#e8e8ed] bg-white p-6"
      >
        <h2 className="text-lg font-semibold text-[#1d1d1f]">
          {content.adminPortal.showroom.heading}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.showroom.nameLabel}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.showroom.phoneLabel}
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.showroom.whatsappLabel}
            </label>
            <input
              type="text"
              value={whatsappDigits}
              onChange={(e) => setWhatsappDigits(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.showroom.hoursLabel}
            </label>
            <input
              type="text"
              required
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
            {content.adminPortal.showroom.addressLabel}
          </label>
          <textarea
            rows={2}
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-[#d2d2d7] p-3 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
            {content.adminPortal.showroom.mapLinkLabel}
          </label>
          <input
            type="url"
            required
            value={mapLink}
            onChange={(e) => setMapLink(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingShowroom}
            className="h-10 rounded-full bg-[#1d1d1f] px-6 text-xs font-semibold text-white"
          >
            {savingShowroom ? content.adminPortal.common.saving : content.adminPortal.common.save}
          </button>
        </div>
      </form>

      <form
        onSubmit={saveHero}
        className="space-y-5 rounded-3xl border border-[#e8e8ed] bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#1d1d1f]">
            {content.adminPortal.showroom.heroHeading}
          </h2>
          <button
            type="button"
            onClick={() =>
              setSlides((prev) => [
                ...prev,
                {
                  id: `slide-${Date.now()}`,
                  eyebrow: content.brand.name,
                  title: content.brand.tagline,
                  subtitle: content.home.showroomSubtitle,
                  ctaLabel: content.home.categoriesViewAll,
                  ctaHref: '/products',
                  secondaryCtaLabel: content.home.showroomContactCta,
                  secondaryCtaHref: '/contact',
                  desktopImage: '/images/products/clock-solar-leaf.jpg',
                  mobileImage: '/images/products/clock-solar-leaf.jpg',
                  imageAlt: content.brand.name,
                  isPlaceholder: false,
                },
              ])
            }
            className="h-9 rounded-full border border-[#d2d2d7] px-4 text-xs font-semibold"
          >
            {content.adminPortal.showroom.addSlideLabel}
          </button>
        </div>

        <div className="space-y-4">
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className="space-y-3 rounded-2xl border border-[#e8e8ed] bg-[#fbfbfd] p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                    {content.adminPortal.showroom.eyebrowLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={slide.eyebrow}
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...slide, eyebrow: e.target.value };
                      setSlides(next);
                    }}
                    className="h-9 w-full rounded-xl border border-[#d2d2d7] bg-white px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                    {content.adminPortal.showroom.slideTitleLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={slide.title}
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...slide, title: e.target.value };
                      setSlides(next);
                    }}
                    className="h-9 w-full rounded-xl border border-[#d2d2d7] bg-white px-3 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                  {content.adminPortal.showroom.slideSubtitleLabel}
                </label>
                <textarea
                  rows={2}
                  required
                  value={slide.subtitle}
                  onChange={(e) => {
                    const next = [...slides];
                    next[idx] = { ...slide, subtitle: e.target.value };
                    setSlides(next);
                  }}
                  className="w-full rounded-xl border border-[#d2d2d7] bg-white p-2.5 text-xs"
                />
              </div>
              <AdminImageUploadField
                label={content.adminPortal.showroom.slideImageLabel}
                value={slide.desktopImage}
                altText={slide.title}
                onChange={(url) => {
                  const next = [...slides];
                  next[idx] = { ...slide, desktopImage: url, mobileImage: url };
                  setSlides(next);
                }}
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingHero}
            className="h-10 rounded-full bg-[#1d1d1f] px-6 text-xs font-semibold text-white"
          >
            {savingHero
              ? content.adminPortal.common.saving
              : content.adminPortal.showroom.saveHeroLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminEnquiriesTab({
  enquiries,
  isAdmin,
  onRefresh,
}: {
  enquiries: EnquiryRowDto[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}) {
  async function updateStatus(id: number, status: 'new' | 'contacted' | 'closed') {
    await fetch('/api/admin/enquiries', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    await onRefresh();
  }

  async function deleteEnquiry(id: number) {
    if (!window.confirm(content.adminPortal.common.confirmDeletePrompt)) {
      return;
    }
    await fetch(`/api/admin/enquiries?id=${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-[#1d1d1f]">
        {content.adminPortal.enquiries.heading}
      </h2>

      {enquiries.length === 0 ? (
        <div className="rounded-2xl border border-[#e8e8ed] bg-white p-8 text-center text-sm text-[#6e6e73]">
          {content.adminPortal.enquiries.empty}
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((item) => {
            const phoneLine = `${content.adminPortal.enquiries.phonePrefix} ${item.phone}`;
            const productLine = item.product_name
              ? `${content.adminPortal.enquiries.productPrefix} ${item.product_name}`
              : null;
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#e8e8ed] bg-white p-5"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1d1d1f]">{item.name}</p>
                  <p className="text-xs text-[#6e6e73]">{phoneLine}</p>
                  {productLine ? (
                    <p className="text-xs font-medium text-[#9a7b16]">{productLine}</p>
                  ) : null}
                  <p className="pt-1 text-sm text-[#1d1d1f]">{item.message}</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={item.status}
                    onChange={(e) =>
                      updateStatus(item.id, e.target.value as 'new' | 'contacted' | 'closed')
                    }
                    className="h-9 rounded-full border border-[#d2d2d7] bg-[#f5f5f7] px-3 text-xs font-semibold"
                  >
                    <option value="new">{content.adminPortal.enquiries.statusNew}</option>
                    <option value="contacted">
                      {content.adminPortal.enquiries.statusContacted}
                    </option>
                    <option value="closed">{content.adminPortal.enquiries.statusClosed}</option>
                  </select>
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => deleteEnquiry(item.id)}
                      aria-label={content.adminPortal.common.delete}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminUsersTab({
  users,
  currentUserId,
  onRefresh,
}: {
  users: PortalUserDto[];
  currentUserId: number;
  onRefresh: () => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'editor'>('editor');
  const [error, setError] = useState<string | null>(null);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || content.adminPortal.common.genericError);
      return;
    }
    setName('');
    setEmail('');
    setPassword('');
    await onRefresh();
  }

  async function deleteUser(id: number) {
    if (!window.confirm(content.adminPortal.common.confirmDeletePrompt)) {
      return;
    }
    await fetch(`/api/admin/users?id=${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-[#1d1d1f]">{content.adminPortal.users.heading}</h2>

      <form
        onSubmit={createUser}
        className="space-y-4 rounded-3xl border border-[#e8e8ed] bg-white p-6"
      >
        <h3 className="text-sm font-semibold text-[#1d1d1f]">
          {content.adminPortal.users.addTitle}
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder={content.adminPortal.users.nameLabel}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-10 rounded-xl border border-[#d2d2d7] px-3 text-sm"
          />
          <input
            type="email"
            required
            placeholder={content.adminPortal.users.emailLabel}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 rounded-xl border border-[#d2d2d7] px-3 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder={content.adminPortal.users.passwordLabel}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 rounded-xl border border-[#d2d2d7] px-3 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value === 'admin' ? 'admin' : 'editor')}
            className="h-10 rounded-xl border border-[#d2d2d7] bg-white px-3 text-sm"
          >
            <option value="editor">{content.adminPortal.common.editorRole}</option>
            <option value="admin">{content.adminPortal.common.adminRole}</option>
          </select>
        </div>
        {error ? <p className="text-xs text-red-600">{error}</p> : null}
        <button
          type="submit"
          className="h-10 rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white"
        >
          {content.adminPortal.users.createUserLabel}
        </button>
      </form>

      <div className="divide-y divide-[#f0f0f3] overflow-hidden rounded-2xl border border-[#e8e8ed] bg-white">
        {users.map((u) => {
          const userMeta = `${u.email} • ${u.role}`;
          return (
            <div key={u.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-semibold text-[#1d1d1f]">{u.name}</p>
                <p className="text-xs text-[#6e6e73]">{userMeta}</p>
              </div>
              {u.id !== currentUserId ? (
                <button
                  type="button"
                  onClick={() => deleteUser(u.id)}
                  aria-label={content.adminPortal.common.delete}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7] text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SIGN_OUT_ALL_LABEL = 'Sign Out All Devices & Sessions';
const SIGN_OUT_ALL_CONFIRM = 'Revoke all active admin sessions across every browser and device?';
const SIGN_OUT_ALL_HINT =
  'Banking inactivity protection automatically ends sessions after 10 minutes of idle time.';

export function AdminSecurityTab({
  activeSessionsCount,
  onSignedOutAll,
}: {
  activeSessionsCount?: number;
  onSignedOutAll?: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setIsError(false);
    const res = await fetch('/api/admin/auth/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setIsError(true);
      setMessage(data.error || content.adminPortal.common.genericError);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setMessage(content.adminPortal.security.passwordUpdatedMsg);
  }

  async function handleRevokeAllSessions() {
    if (!window.confirm(SIGN_OUT_ALL_CONFIRM)) {
      return;
    }
    setRevokingAll(true);
    try {
      const res = await fetch('/api/admin/security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revoke_all_sessions' }),
      });
      if (res.ok) {
        onSignedOutAll?.();
      }
    } finally {
      setRevokingAll(false);
    }
  }

  const sessionsSummary =
    typeof activeSessionsCount === 'number'
      ? `Active sessions: ${activeSessionsCount} · ${SIGN_OUT_ALL_HINT}`
      : SIGN_OUT_ALL_HINT;

  return (
    <div className="max-w-xl space-y-6">
      <div className="space-y-5 rounded-3xl border border-[#eae5d9] bg-white p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#343d32]" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-semibold text-[#1e1b16]">
              {content.adminPortal.security.heading}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6b655b]">
              {content.adminPortal.security.description}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 border-t border-[#eae5d9] pt-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1e1b16]">
              {content.adminPortal.security.currentPasswordLabel}
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#eae5d9] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1e1b16]">
              {content.adminPortal.security.newPasswordLabel}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#eae5d9] px-3 text-sm"
            />
          </div>
          {message ? (
            <p className={`text-xs font-medium ${isError ? 'text-red-600' : 'text-[#343d32]'}`}>
              {message}
            </p>
          ) : null}
          <button
            type="submit"
            className="h-10 rounded-full bg-[#1e1b16] px-6 text-xs font-semibold text-white hover:bg-[#a44a1d]"
          >
            {content.adminPortal.security.updatePasswordLabel}
          </button>
        </form>
      </div>

      <div className="space-y-3 rounded-3xl border border-[#eae5d9] bg-white p-6">
        <p className="text-xs leading-relaxed text-[#6b655b]">{sessionsSummary}</p>
        <button
          type="button"
          disabled={revokingAll}
          onClick={() => void handleRevokeAllSessions()}
          className="inline-flex h-10 items-center justify-center rounded-full border border-red-200 bg-red-50 px-5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50"
        >
          {SIGN_OUT_ALL_LABEL}
        </button>
      </div>
    </div>
  );
}
