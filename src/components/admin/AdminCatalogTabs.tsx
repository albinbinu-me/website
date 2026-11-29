'use client';

import Image from 'next/image';
import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { AdminImageUploadField } from '@/components/admin/AdminImageUploadField';
import type { BrandRowDto, CategoryRowDto, OfferRowDto } from '@/components/admin/admin-types';
import { content } from '@/content/site';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminCategoriesTab({
  categories,
  onRefresh,
}: {
  categories: CategoryRowDto[];
  onRefresh: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<{
    id?: number;
    name: string;
    slug: string;
    description: string;
    imageUrl: string;
    sortOrder: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/categories', {
        method: editing.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editing,
          slug: editing.slug || slugify(editing.name),
        }),
      });
      if (res.ok) {
        setEditing(null);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm(content.adminPortal.common.confirmDeletePrompt)) {
      return;
    }
    await fetch(`/api/admin/categories?id=${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#1d1d1f]">
          {content.adminPortal.categories.heading}
        </h2>
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: '',
              slug: '',
              description: '',
              imageUrl: '',
              sortOrder: categories.length + 1,
            })
          }
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{content.adminPortal.common.addNew}</span>
        </button>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-[#d2d2d7] bg-white p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#1d1d1f]">
              {editing.id
                ? content.adminPortal.categories.editTitle
                : content.adminPortal.categories.addTitle}
            </h3>
            <button type="button" onClick={() => setEditing(null)}>
              <X className="h-4 w-4 text-[#6e6e73]" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.categories.nameLabel}
              </label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setEditing((prev) =>
                    prev ? { ...prev, name, slug: prev.id ? prev.slug : slugify(name) } : prev,
                  );
                }}
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.categories.slugLabel}
              </label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, slug: slugify(e.target.value) } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.categories.orderLabel}
              </label>
              <input
                type="number"
                value={editing.sortOrder}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev ? { ...prev, sortOrder: Number(e.target.value) || 0 } : prev,
                  )
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
          </div>

          <AdminImageUploadField
            label={content.adminPortal.categories.imageUrlLabel}
            value={editing.imageUrl}
            altText={editing.name}
            onChange={(url) => setEditing((prev) => (prev ? { ...prev, imageUrl: url } : prev))}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.categories.descLabel}
            </label>
            <textarea
              rows={2}
              value={editing.description}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, description: e.target.value } : prev))
              }
              className="w-full rounded-xl border border-[#d2d2d7] p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 rounded-full border border-[#d2d2d7] px-5 text-xs font-semibold"
            >
              {content.adminPortal.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-full bg-[#1d1d1f] px-6 text-xs font-semibold text-white"
            >
              {saving ? content.adminPortal.common.saving : content.adminPortal.common.save}
            </button>
          </div>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const catMeta = `${cat.slug} • #${cat.sort_order}`;
          return (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#e8e8ed] bg-white p-4"
            >
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#f5f5f7]">
                  {cat.image_url ? (
                    <Image src={cat.image_url} alt={cat.name} fill className="object-cover" />
                  ) : null}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1d1d1f]">{cat.name}</p>
                  <p className="text-xs text-[#6e6e73]">{catMeta}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      id: cat.id,
                      name: cat.name,
                      slug: cat.slug,
                      description: cat.description,
                      imageUrl: cat.image_url,
                      sortOrder: cat.sort_order,
                    })
                  }
                  aria-label={content.adminPortal.common.edit}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id)}
                  aria-label={content.adminPortal.common.delete}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7] text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminBrandsTab({
  brands,
  onRefresh,
}: {
  brands: BrandRowDto[];
  onRefresh: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<{
    id?: number;
    name: string;
    slug: string;
    tagline: string;
    imageUrl: string;
    sortOrder: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/brands', {
        method: editing.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editing,
          slug: editing.slug || slugify(editing.name),
        }),
      });
      if (res.ok) {
        setEditing(null);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm(content.adminPortal.common.confirmDeletePrompt)) {
      return;
    }
    await fetch(`/api/admin/brands?id=${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#1d1d1f]">
          {content.adminPortal.brands.heading}
        </h2>
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: '',
              slug: '',
              tagline: '',
              imageUrl: '',
              sortOrder: brands.length + 1,
            })
          }
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{content.adminPortal.common.addNew}</span>
        </button>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-[#d2d2d7] bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.brands.nameLabel}
              </label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setEditing((prev) =>
                    prev ? { ...prev, name, slug: prev.id ? prev.slug : slugify(name) } : prev,
                  );
                }}
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.brands.slugLabel}
              </label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, slug: slugify(e.target.value) } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.brands.orderLabel}
              </label>
              <input
                type="number"
                value={editing.sortOrder}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev ? { ...prev, sortOrder: Number(e.target.value) || 0 } : prev,
                  )
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.brands.taglineLabel}
            </label>
            <input
              type="text"
              value={editing.tagline}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, tagline: e.target.value } : prev))
              }
              className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
            />
          </div>

          <AdminImageUploadField
            label={content.adminPortal.brands.imageUrlLabel}
            value={editing.imageUrl}
            altText={editing.name}
            onChange={(url) => setEditing((prev) => (prev ? { ...prev, imageUrl: url } : prev))}
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 rounded-full border border-[#d2d2d7] px-5 text-xs font-semibold"
            >
              {content.adminPortal.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-full bg-[#1d1d1f] px-6 text-xs font-semibold text-white"
            >
              {saving ? content.adminPortal.common.saving : content.adminPortal.common.save}
            </button>
          </div>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map((brand) => (
          <div
            key={brand.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#e8e8ed] bg-white p-4"
          >
            <div>
              <p className="text-sm font-semibold text-[#1d1d1f]">{brand.name}</p>
              <p className="text-xs text-[#6e6e73]">{brand.tagline}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    id: brand.id,
                    name: brand.name,
                    slug: brand.slug,
                    tagline: brand.tagline,
                    imageUrl: brand.image_url,
                    sortOrder: brand.sort_order,
                  })
                }
                aria-label={content.adminPortal.common.edit}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(brand.id)}
                aria-label={content.adminPortal.common.delete}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7] text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminOffersTab({
  offers,
  onRefresh,
}: {
  offers: OfferRowDto[];
  onRefresh: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<{
    id?: number;
    title: string;
    slug: string;
    subtitle: string;
    badge: string;
    desktopBanner: string;
    mobileBanner: string;
    startDate: string;
    endDate: string;
    linkedSlugsCsv: string;
    ctaLabel: string;
    ctaLink: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) {
      return;
    }
    setSaving(true);
    try {
      const slug = editing.slug || slugify(editing.title);
      const res = await fetch('/api/admin/offers', {
        method: editing.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editing.id,
          title: editing.title,
          slug,
          subtitle: editing.subtitle,
          badge: editing.badge,
          desktopBanner: editing.desktopBanner,
          mobileBanner: editing.mobileBanner,
          startDate: editing.startDate,
          endDate: editing.endDate,
          linkedProductSlugs: editing.linkedSlugsCsv
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          ctaLabel: editing.ctaLabel,
          ctaLink: editing.ctaLink || `/offers/${slug}`,
        }),
      });
      if (res.ok) {
        setEditing(null);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm(content.adminPortal.common.confirmDeletePrompt)) {
      return;
    }
    await fetch(`/api/admin/offers?id=${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#1d1d1f]">
          {content.adminPortal.offers.heading}
        </h2>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              slug: '',
              subtitle: '',
              badge: content.home.offersEyebrow,
              desktopBanner: '/images/placeholders/offer-banner-desktop.svg',
              mobileBanner: '/images/placeholders/offer-banner-mobile.svg',
              startDate: new Date().toISOString().slice(0, 10),
              endDate: new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10),
              linkedSlugsCsv: '',
              ctaLabel: content.offersPage.viewOfferCta,
              ctaLink: '/offers',
            })
          }
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{content.adminPortal.common.addNew}</span>
        </button>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-[#d2d2d7] bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.offers.titleLabel}
              </label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setEditing((prev) =>
                    prev ? { ...prev, title, slug: prev.id ? prev.slug : slugify(title) } : prev,
                  );
                }}
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.offers.slugLabel}
              </label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, slug: slugify(e.target.value) } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.offers.startDateLabel}
              </label>
              <input
                type="date"
                required
                value={editing.startDate}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, startDate: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.offers.endDateLabel}
              </label>
              <input
                type="date"
                required
                value={editing.endDate}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, endDate: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.offers.ctaLabel}
              </label>
              <input
                type="text"
                required
                value={editing.ctaLabel}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, ctaLabel: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.offers.ctaLinkLabel}
              </label>
              <input
                type="text"
                required
                value={editing.ctaLink}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, ctaLink: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
              />
            </div>
          </div>

          <AdminImageUploadField
            label={content.adminPortal.offers.desktopBannerLabel}
            value={editing.desktopBanner}
            altText={editing.title}
            onChange={(url) =>
              setEditing((prev) => (prev ? { ...prev, desktopBanner: url } : prev))
            }
          />
          <AdminImageUploadField
            label={content.adminPortal.offers.mobileBannerLabel}
            value={editing.mobileBanner}
            altText={editing.title}
            onChange={(url) => setEditing((prev) => (prev ? { ...prev, mobileBanner: url } : prev))}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.offers.linkedProductsLabel}
            </label>
            <input
              type="text"
              value={editing.linkedSlugsCsv}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, linkedSlugsCsv: e.target.value } : prev))
              }
              className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.offers.subtitleLabel}
            </label>
            <textarea
              rows={2}
              value={editing.subtitle}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, subtitle: e.target.value } : prev))
              }
              className="w-full rounded-xl border border-[#d2d2d7] p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 rounded-full border border-[#d2d2d7] px-5 text-xs font-semibold"
            >
              {content.adminPortal.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-full bg-[#1d1d1f] px-6 text-xs font-semibold text-white"
            >
              {saving ? content.adminPortal.common.saving : content.adminPortal.common.save}
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        {offers.map((offer) => {
          const isActive = new Date(offer.start_date) <= now && new Date(offer.end_date) >= now;
          return (
            <div
              key={offer.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e8e8ed] bg-white p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#1d1d1f]">{offer.title}</p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isActive ? 'bg-emerald-50 text-[#15803d]' : 'bg-[#f5f5f7] text-[#6e6e73]'
                    }`}
                  >
                    {isActive
                      ? content.adminPortal.offers.activePill
                      : content.adminPortal.offers.expiredPill}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6e6e73]">{offer.subtitle}</p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      id: offer.id,
                      title: offer.title,
                      slug: offer.slug,
                      subtitle: offer.subtitle,
                      badge: offer.badge,
                      desktopBanner: offer.desktop_banner,
                      mobileBanner: offer.mobile_banner,
                      startDate: offer.start_date.slice(0, 10),
                      endDate: offer.end_date.slice(0, 10),
                      linkedSlugsCsv: (offer.linked_product_slugs_json || []).join(', '),
                      ctaLabel: offer.cta_label,
                      ctaLink: offer.cta_link,
                    })
                  }
                  aria-label={content.adminPortal.common.edit}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(offer.id)}
                  aria-label={content.adminPortal.common.delete}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7] text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
