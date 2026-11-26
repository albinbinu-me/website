'use client';

import { useState, type ChangeEvent } from 'react';
import { content } from '@/content/site';
import { SAMPLE_PRODUCT_CSV, type CsvImportSummary } from '@/lib/csv-import';

export function ProductCsvImportBanner() {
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
        window.location.reload();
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
    <div
      style={{
        marginBottom: '1.25rem',
        padding: '1rem 1.25rem',
        borderRadius: '10px',
        border: '1px solid var(--theme-elevation-150)',
        backgroundColor: 'var(--theme-elevation-50)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div>
          <strong style={{ display: 'block', fontSize: '0.95rem' }}>
            {content.adminCsvImport.heading}
          </strong>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.8 }}>
            {content.adminCsvImport.description}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '6px',
              border: '1px solid var(--theme-elevation-300)',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            {content.adminCsvImport.downloadTemplateLabel}
          </button>

          <label
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '6px',
              backgroundColor: 'var(--theme-text)',
              color: 'var(--theme-bg)',
              cursor: isImporting ? 'wait' : 'pointer',
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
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
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>

      {summaryText && result ? (
        <div style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}>
          <span>{summaryText}</span>
          {result.errors.length > 0 ? (
            <ul style={{ marginTop: '0.4rem', paddingLeft: '1.2rem' }}>
              {result.errors.map((err) => {
                const lineText = `${content.adminCsvImport.rowPrefix} ${err.row}: ${err.message}`;
                return <li key={`${err.row}-${err.message}`}>{lineText}</li>;
              })}
            </ul>
          ) : null}
        </div>
      ) : null}

      {formattedError ? (
        <p style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--theme-error-500)' }}>
          {formattedError}
        </p>
      ) : null}
    </div>
  );
}
