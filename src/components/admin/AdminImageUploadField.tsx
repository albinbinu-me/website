'use client';

import { useState, type ChangeEvent } from 'react';
import { Upload } from 'lucide-react';
import { content } from '@/content/site';

interface AdminImageUploadFieldProps {
  label: string;
  value: string;
  altText?: string;
  onChange: (url: string) => void;
}

export function AdminImageUploadField({
  label,
  value,
  altText,
  onChange,
}: AdminImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError(content.adminPortal.common.imageTooLarge);
      event.target.value = '';
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (altText) {
        formData.append('alt', altText);
      }

      const res = await fetch('/api/admin/media', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || content.adminPortal.common.genericError);
      } else {
        onChange(data.url);
      }
    } catch {
      setError(content.adminPortal.common.genericError);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-[#1d1d1f]">{label}</label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 min-w-[200px] flex-1 rounded-xl border border-[#d2d2d7] bg-white px-3 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-none"
        />
        <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-3.5 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed]">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {uploading
              ? content.adminPortal.common.uploadingImage
              : content.adminPortal.common.uploadImage}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            disabled={uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
