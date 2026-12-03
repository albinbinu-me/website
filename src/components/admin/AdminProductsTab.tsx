'use client';

import Image from 'next/image';
import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { AdminImageUploadField } from '@/components/admin/AdminImageUploadField';
import { ProductCsvImportBanner } from '@/components/admin/ProductCsvImportBanner';
import type { BrandRowDto, CategoryRowDto, ProductRowDto } from '@/components/admin/admin-types';
import { content } from '@/content/site';
import { formatInrPrice } from '@/lib/whatsapp';

interface AdminProductsTabProps {
  products: ProductRowDto[];
  categories: CategoryRowDto[];
  brands: BrandRowDto[];
  onRefresh: () => Promise<void>;
}

interface ProductFormState {
  id?: number;
  name: string;
  slug: string;
  categorySlug: string;
  subCategory: string;
  brandName: string;
  imageUrl: string;
  shortDescription: string;
  description: string;
  price: string;
  mrp: string;
  stockQty: string;
  featured: boolean;
  status: 'available' | 'sold_out';
  specs: Array<{ label: string; value: string }>;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminProductsTab({
  products,
  categories,
  brands,
  onRefresh,
}: AdminProductsTabProps) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return true;
    }
    return [p.name, p.slug, p.category_slug, p.brand_name].join(' ').toLowerCase().includes(q);
  });

  function openNew() {
    setFeedback(null);
    setEditing({
      name: '',
      slug: '',
      categorySlug: categories[0]?.slug ?? 'clocks',
      subCategory: '',
      brandName: brands[0]?.name ?? '',
      imageUrl: '',
      shortDescription: '',
      description: '',
      price: '',
      mrp: '',
      stockQty: '15',
      featured: false,
      status: 'available',
      specs: [{ label: '', value: '' }],
    });
  }

  function openEdit(item: ProductRowDto) {
    setFeedback(null);
    setEditing({
      id: item.id,
      name: item.name,
      slug: item.slug,
      categorySlug: item.category_slug,
      subCategory: item.sub_category ?? '',
      brandName: item.brand_name,
      imageUrl: item.images_json[0]?.url ?? '',
      shortDescription: item.short_description,
      description: item.description,
      price: typeof item.price === 'number' ? String(item.price) : '',
      mrp: typeof item.mrp === 'number' ? String(item.mrp) : '',
      stockQty: typeof item.stock_qty === 'number' ? String(item.stock_qty) : '15',
      featured: item.featured,
      status: item.status,
      specs:
        Array.isArray(item.specs_json) && item.specs_json.length > 0
          ? item.specs_json
          : [{ label: '', value: '' }],
    });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) {
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const cleanSpecs = editing.specs.filter(
        (row) => row.label.trim().length > 0 && row.value.trim().length > 0,
      );
      const payload = {
        ...(editing.id ? { id: editing.id } : {}),
        name: editing.name,
        slug: editing.slug || slugify(editing.name),
        categorySlug: editing.categorySlug,
        subCategory: editing.subCategory,
        brandName: editing.brandName,
        images: editing.imageUrl.trim()
          ? [{ url: editing.imageUrl.trim(), alt: editing.name }]
          : [],
        shortDescription: editing.shortDescription,
        description: editing.description || editing.shortDescription,
        specs: cleanSpecs,
        price: editing.price.trim() ? Number(editing.price) : null,
        mrp: editing.mrp.trim() ? Number(editing.mrp) : null,
        stockQty: editing.stockQty.trim() ? Math.max(0, Number(editing.stockQty) || 0) : 15,
        featured: editing.featured,
        status: editing.status,
      };

      const res = await fetch('/api/admin/products', {
        method: editing.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error || content.adminPortal.common.genericError);
      } else {
        setEditing(null);
        setFeedback(content.adminPortal.common.savedSuccess);
        await onRefresh();
      }
    } catch {
      setFeedback(content.adminPortal.common.genericError);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm(content.adminPortal.common.confirmDeletePrompt)) {
      return;
    }
    await fetch(`/api/admin/products?id=${id}`, { method: 'DELETE' });
    setFeedback(content.adminPortal.common.deletedSuccess);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <ProductCsvImportBanner onImported={onRefresh} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#1d1d1f]">
          {content.adminPortal.products.heading}
        </h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={content.adminPortal.common.searchPlaceholder}
            className="h-10 w-56 rounded-full border border-[#d2d2d7] bg-white px-4 text-sm focus:border-[#1d1d1f] focus:outline-none"
          />
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#333336]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{content.adminPortal.common.addNew}</span>
          </button>
        </div>
      </div>

      {feedback ? (
        <p className="rounded-xl border border-[#d2d2d7] bg-white px-4 py-2.5 text-xs font-medium text-[#1d1d1f]">
          {feedback}
        </p>
      ) : null}

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-[#d2d2d7] bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#e8e8ed] pb-3">
            <h3 className="text-base font-semibold text-[#1d1d1f]">
              {editing.id
                ? content.adminPortal.products.editTitle
                : content.adminPortal.products.addTitle}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#f5f5f7]"
              aria-label={content.adminPortal.common.cancel}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.nameLabel}
              </label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setEditing((prev) =>
                    prev
                      ? {
                          ...prev,
                          name: nextName,
                          slug: prev.id ? prev.slug : slugify(nextName),
                        }
                      : prev,
                  );
                }}
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.slugLabel}
              </label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, slug: slugify(e.target.value) } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.categoryLabel}
              </label>
              <select
                value={editing.categorySlug}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, categorySlug: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] bg-white px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.subCategoryLabel}
              </label>
              <input
                type="text"
                value={editing.subCategory}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, subCategory: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.brandLabel}
              </label>
              <input
                type="text"
                value={editing.brandName}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, brandName: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.priceLabel}
              </label>
              <input
                type="number"
                min={0}
                value={editing.price}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, price: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.mrpLabel}
              </label>
              <input
                type="number"
                min={0}
                value={editing.mrp}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, mrp: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.stockQtyLabel}
              </label>
              <input
                type="number"
                min={0}
                value={editing.stockQty}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, stockQty: e.target.value } : prev))
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.statusLabel}
              </label>
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev
                      ? {
                          ...prev,
                          status: e.target.value === 'sold_out' ? 'sold_out' : 'available',
                        }
                      : prev,
                  )
                }
                className="h-10 w-full rounded-xl border border-[#d2d2d7] bg-white px-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
              >
                <option value="available">{content.adminPortal.products.availableOption}</option>
                <option value="sold_out">{content.adminPortal.products.soldOutOption}</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-5">
              <input
                id="prod-featured"
                type="checkbox"
                checked={editing.featured}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, featured: e.target.checked } : prev))
                }
                className="h-4 w-4 rounded border-[#d2d2d7]"
              />
              <label htmlFor="prod-featured" className="text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.featuredLabel}
              </label>
            </div>
          </div>

          <AdminImageUploadField
            label={content.adminPortal.products.imageUrlLabel}
            value={editing.imageUrl}
            altText={editing.name}
            onChange={(url) => setEditing((prev) => (prev ? { ...prev, imageUrl: url } : prev))}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.products.shortDescLabel}
            </label>
            <textarea
              required
              rows={2}
              value={editing.shortDescription}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, shortDescription: e.target.value } : prev))
              }
              className="w-full rounded-xl border border-[#d2d2d7] p-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
              {content.adminPortal.products.descLabel}
            </label>
            <textarea
              rows={3}
              value={editing.description}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, description: e.target.value } : prev))
              }
              className="w-full rounded-xl border border-[#d2d2d7] p-3 text-sm focus:border-[#1d1d1f] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.products.specsLabel}
              </span>
              <button
                type="button"
                onClick={() =>
                  setEditing((prev) =>
                    prev ? { ...prev, specs: [...prev.specs, { label: '', value: '' }] } : prev,
                  )
                }
                className="text-xs font-semibold text-[#1d1d1f] underline"
              >
                {content.adminPortal.products.addSpecLabel}
              </button>
            </div>
            {editing.specs.map((spec, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={spec.label}
                  placeholder={content.adminPortal.products.specKeyPlaceholder}
                  onChange={(e) => {
                    const next = [...editing.specs];
                    next[idx] = { label: e.target.value, value: spec.value };
                    setEditing((prev) => (prev ? { ...prev, specs: next } : prev));
                  }}
                  className="h-9 rounded-xl border border-[#d2d2d7] px-3 text-xs"
                />
                <input
                  type="text"
                  value={spec.value}
                  placeholder={content.adminPortal.products.specValuePlaceholder}
                  onChange={(e) => {
                    const next = [...editing.specs];
                    next[idx] = { label: spec.label, value: e.target.value };
                    setEditing((prev) => (prev ? { ...prev, specs: next } : prev));
                  }}
                  className="h-9 rounded-xl border border-[#d2d2d7] px-3 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-10 rounded-full border border-[#d2d2d7] px-5 text-xs font-semibold text-[#1d1d1f]"
            >
              {content.adminPortal.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-full bg-[#1d1d1f] px-6 text-xs font-semibold text-white hover:bg-[#333336]"
            >
              {saving ? content.adminPortal.common.saving : content.adminPortal.common.save}
            </button>
          </div>
        </form>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[#e8e8ed] bg-white">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#6e6e73]">
            {content.adminPortal.common.noResults}
          </p>
        ) : (
          <div className="divide-y divide-[#f0f0f3]">
            {filtered.map((item) => {
              const thumb = item.images_json[0]?.url;
              const productMeta = `${item.category_slug} • ${item.brand_name || content.brand.name}`;
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-[#fbfbfd]"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#f5f5f7]">
                      {thumb ? (
                        <Image src={thumb} alt={item.name} fill className="object-cover" />
                      ) : null}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1d1d1f]">{item.name}</p>
                      <p className="text-xs text-[#6e6e73]">{productMeta}</p>
                      <p className="mt-0.5 text-xs font-medium text-[#1d1d1f]">
                        {typeof item.price === 'number'
                          ? formatInrPrice(item.price)
                          : content.productCard.enquireForPrice}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        item.status === 'available'
                          ? 'bg-emerald-50 text-[#15803d]'
                          : 'bg-[#f5f5f7] text-[#6e6e73]'
                      }`}
                    >
                      {item.status === 'available'
                        ? content.productCard.availableBadge
                        : content.productCard.soldOutBadge}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={content.adminPortal.common.edit}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] text-[#1d1d1f] hover:bg-[#f5f5f7]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={content.adminPortal.common.delete}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
