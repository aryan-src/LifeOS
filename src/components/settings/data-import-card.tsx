'use client';

import React, { useContext, useId, useRef, useState } from 'react';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { Upload, CheckCircle2, AlertCircle, FileUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { importAccountData } from '@/lib/actions/import';
import { MAX_IMPORT_FILE_BYTES } from '@/lib/import/schema';
import type { ImportResultData } from '@/lib/import/engine';

export function DataImportCard() {
  const router = useContext(AppRouterContext);
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [pendingRawJson, setPendingRawJson] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportResultData | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFile = async (file: File) => {
    if (isValidating || isImporting) return;
    setStatusMessage(null);

    const isJsonName = file.name.toLowerCase().endsWith('.json');
    const isJsonMime =
      file.type === '' ||
      file.type === 'application/json' ||
      file.type === 'text/json';

    if (!isJsonName && !isJsonMime) {
      setStatusMessage({
        type: 'error',
        text: 'Wrong file type. Please choose a .json Stash export file.',
      });
      resetFileInput();
      return;
    }

    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setStatusMessage({
        type: 'error',
        text: 'File is too large. Maximum supported size is 5 MB.',
      });
      resetFileInput();
      return;
    }

    let rawText = '';
    try {
      rawText = await file.text();
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Unreadable file. Please choose a valid .json file.',
      });
      resetFileInput();
      return;
    }

    setIsValidating(true);
    try {
      const res = await importAccountData(rawText, { dryRun: true });
      if (!res.success || !res.data) {
        setStatusMessage({
          type: 'error',
          text: res.error || 'This file is not a valid Stash export.',
        });
        resetFileInput();
        return;
      }

      setPendingRawJson(rawText);
      setPreview(res.data);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Import failed. Nothing was changed.',
      });
      resetFileInput();
    } finally {
      setIsValidating(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingRawJson || !preview || preview.totalToAdd === 0 || isImporting) {
      return;
    }

    setIsImporting(true);
    try {
      const res = await importAccountData(pendingRawJson, { dryRun: false });
      if (!res.success || !res.data) {
        setPreview(null);
        setPendingRawJson(null);
        setStatusMessage({
          type: 'error',
          text: res.error || 'Import failed. Nothing was changed.',
        });
        resetFileInput();
        return;
      }

      const added = res.data.totalToAdd;
      const skipped = res.data.totalDuplicates;
      setPreview(null);
      setPendingRawJson(null);
      resetFileInput();
      setStatusMessage({
        type: 'success',
        text: `Imported ${added} ${added === 1 ? 'item' : 'items'}. Skipped ${skipped} ${skipped === 1 ? 'duplicate' : 'duplicates'}.`,
      });
      router?.refresh();
    } catch {
      setPreview(null);
      setPendingRawJson(null);
      resetFileInput();
      setStatusMessage({
        type: 'error',
        text: 'Import failed. Nothing was changed.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleCloseModal = () => {
    if (isImporting) return;
    setPreview(null);
    setPendingRawJson(null);
    resetFileInput();
  };

  return (
    <>
      <Card
        as="section"
        id="sectionImportData"
        data-purpose="settings-import-card"
        padding="none"
        surface="lowest"
        className={`rounded-2xl border-outline-variant p-5 sm:p-6 flex flex-col gap-3.5 transition-colors ${
          isDragging ? 'border-secondary bg-secondary/5' : ''
        }`}
        onDragOver={(e: React.DragEvent<HTMLElement>) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e: React.DragEvent<HTMLElement>) => {
          e.preventDefault();
          setIsDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) void handleFile(dropped);
        }}
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-sans text-body-md font-semibold text-on-surface">
            Import data
          </h2>
          <p className="font-sans text-body-sm text-on-surface-variant">
            Add data from a Stash export file. Existing data stays as it is.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor={inputId}
            className="font-sans text-label-sm font-medium text-on-surface"
          >
            Stash JSON export file
          </label>
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept=".json,application/json"
            disabled={isValidating || isImporting}
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected) void handleFile(selected);
            }}
            className="sr-only"
          />

          <button
            type="button"
            disabled={isValidating || isImporting}
            onClick={() => fileInputRef.current?.click()}
            data-purpose="import-choose-file-btn"
            className="flex w-full items-center justify-between rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-left transition-colors hover:border-secondary hover:bg-surface-container disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
          >
            <span className="flex items-center gap-2.5 min-w-0 font-sans text-body-sm font-medium text-on-surface">
              <FileUp className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
              <span className="truncate">
                {isValidating ? 'Checking file…' : 'Choose file'}
              </span>
            </span>
            <Upload className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
          </button>

          <p className="font-sans text-body-xs text-on-surface-variant">
            Tip: export your current data first, if you want a backup.
          </p>
        </div>

        {statusMessage && (
          <div
            role="status"
            data-purpose="import-status-banner"
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 font-sans text-body-sm ${
              statusMessage.type === 'success'
                ? 'border-secondary/30 bg-secondary/10 text-on-surface'
                : 'border-error/30 bg-error-container text-on-error-container'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </Card>

      <Modal
        open={preview !== null}
        onClose={handleCloseModal}
        title="Import preview"
        description="Review what will be added to your account. Existing items will not be overwritten."
        maxWidth="lg"
        closeOnBackdrop={!isImporting}
      >
        {preview && (
          <div className="flex flex-col gap-4">
            <div className="overflow-x-auto rounded-xl border border-outline-variant">
              <table className="w-full text-left border-collapse font-sans text-body-sm">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                    <th scope="col" className="px-3.5 py-2 font-medium">
                      Data type
                    </th>
                    <th scope="col" className="px-3.5 py-2 font-medium text-right">
                      To add
                    </th>
                    <th scope="col" className="px-3.5 py-2 font-medium text-right">
                      Duplicates
                    </th>
                    <th scope="col" className="px-3.5 py-2 font-medium text-right">
                      Invalid
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50 text-on-surface">
                  {preview.tables.map((row) => (
                    <tr key={row.table}>
                      <td className="px-3.5 py-2 font-medium">{row.label}</td>
                      <td className="px-3.5 py-2 text-right font-mono tabular-nums">
                        {row.toAdd}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono tabular-nums text-on-surface-variant">
                        {row.duplicates}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono tabular-nums text-on-surface-variant">
                        {row.invalid + row.missingParent}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {preview.errors.length > 0 && (
              <div className="rounded-xl border border-error/30 bg-error-container/50 p-3 text-body-xs text-on-error-container">
                <p className="font-semibold">
                  First {preview.errors.length} validation{' '}
                  {preview.errors.length === 1 ? 'issue' : 'issues'}:
                </p>
                <ul className="mt-1 list-disc pl-4 space-y-0.5">
                  {preview.errors.map((err, idx) => (
                    <li key={`${err.table}-${err.row}-${idx}`}>
                      {err.table} row {err.row} ({err.field}): {err.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={isImporting}
                className="rounded-full border border-outline-variant px-4 py-2 font-sans text-body-sm font-medium text-on-surface transition-colors hover:bg-surface-container disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmImport()}
                disabled={isImporting || preview.totalToAdd === 0}
                data-purpose="import-confirm-btn"
                className="rounded-full bg-primary px-4 py-2 font-sans text-body-sm font-medium text-on-primary transition-opacity hover:opacity-95 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
              >
                {isImporting ? 'Importing…' : 'Import'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
