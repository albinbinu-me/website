'use client';

import { useState, type ChangeEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import { content } from '@/content/site';
import { SAMPLE_PRODUCT_CSV, type CsvImportSummary } from '@/lib/csv-template';

interface ProductCsvImportBannerProps {
  onImported?: () => void;
}

export function ProductCsvImportBanner({ onImported }: ProductCsvImportBannerProps) {
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<CsvImportSummary | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleDownloadTemplate() {
    const blob = new Blob([SAMPLE_PRODUCT_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', content.adminCsvImport.sampleFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setIsImporting(true);
    setResult(null);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/admin/import-products', {
        method: 'POST',
        body: formData,
      });

      const data = (await response.json()) as CsvImportSummary & { error?: string };
      if (!response.ok) {
        setErrorMessage(data.error || content.adminCsvImport.errorPrefix);
      } else {
        setResult(data);
        if (onImported) {
          onImported();
        }
      }
    } catch {
      setErrorMessage(content.adminCsvImport.errorPrefix);
    } finally {
      setIsImporting(false);
      event.target.value = '';
    }
  }

  const summaryText = result
    ? `${content.adminCsvImport.successPrefix} ${result.created} ${content.adminCsvImport.createdLabel}, ${result.updated} ${content.adminCsvImport.updatedLabel}`
    : null;
  const formattedError = errorMessage
    ? `${content.adminCsvImport.errorPrefix} ${errorMessage}`
    : null;

  return (
    <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#1d1d1f]">{content.adminCsvImport.heading}</h3>
          <p className="mt-1 text-xs text-[#6e6e73]">{content.adminCsvImport.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-[#f5f5f7] px-4 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.adminCsvImport.downloadTemplateLabel}</span>
          </button>

          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#333336]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isImporting
                ? content.adminCsvImport.importingLabel
                : content.adminCsvImport.uploadLabel}
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              disabled={isImporting}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {summaryText && result ? (
        <div className="mt-3 rounded-xl bg-[#f5f5f7] p-3 text-xs text-[#1d1d1f]">
          <p className="font-semibold text-[#15803d]">{summaryText}</p>
          {result.errors.length > 0 ? (
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-red-600">
              {result.errors.map((err) => {
                const lineText = `${content.adminCsvImport.rowPrefix} ${err.row}: ${err.message}`;
                return <li key={`${err.row}-${err.message}`}>{lineText}</li>;
              })}
            </ul>
          ) : null}
        </div>
      ) : null}

      {formattedError ? (
        <p className="mt-3 text-xs font-medium text-red-600">{formattedError}</p>
      ) : null}
    </div>
  );
}
