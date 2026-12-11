"use client";

import { useState, type RefObject } from "react";
import { BiSolidZap } from "react-icons/bi";
import { FiSend, FiTrash2, FiUpload } from "react-icons/fi";
import { FaRegCopy } from "react-icons/fa";
import BeatLoader from "react-spinners/BeatLoader";
import MarkdownAnswer from "@/components/MarkdownAnswer";
import ToggleSwitch from "@/components/ToggleSwitch";

type SearchPrefix = "a:" | "y:" | "aff:" | "c:";
type SearchYearRange = [string, string];
type RagSource = {
  chunk_id?: string;
  href?: string;
  label?: string;
  document_id?: string;
  filename?: string;
  page?: number;
};

type SearchControlsProps = {
  aiAnswer: string;
  clearingAttachments: boolean;
  aiDocumentStatus: string;
  aiEnabled: boolean;
  aiError: string | null;
  aiLoading: boolean;
  aiSessionReady: boolean;
  aiSessionError: boolean;
  onRetryAiSession: () => void;
  onStartNewSession?: () => void;
  aiSources: RagSource[];
  canSearch: boolean;
  err: string | null;
  hasItems: boolean;
  attachments: { id: string | null; filename: string; size: number | null }[];
  loading: boolean;
  onApplyPrefix: (prefix: SearchPrefix) => void;
  onAskAi: () => void;
  onCopyAiAnswer: () => Promise<void>;
  deletingAttachment: string | null;
  onDeleteAttachment: (id: string) => void;
  onClearAttachments: () => void;
  onRequestUpload: () => void;
  onToggleAi: (enabled: boolean) => void;
  onUploadDocument: (files: File[]) => void;
  onQueryChange: (next: string) => void;
  onYearRangeChange: (next: SearchYearRange) => void;
  prefixButtonClass: string;
  query: string;
  searchInputClass: string;
  searchInputRef: RefObject<HTMLInputElement | null>;
  uploadDocumentsLoading: boolean;
  uploadDocumentsReady: boolean;
  yearRange: SearchYearRange;
};

function formatFileSize(bytes: number): string {
  const units = ["B", "kB", "MB", "GB", "TB", "PB"];
  let size = bytes;
  let unit = 0;
  while (Math.round(size) >= 1000 && unit < units.length - 1) {
    size /= 1000;
    unit++;
  }
  return `${Math.round(size)} ${units[unit]}`;
}

export default function SearchControls(props: SearchControlsProps) {
  const {
    aiAnswer,
    clearingAttachments,
    aiDocumentStatus,
    aiEnabled,
    aiError,
    aiLoading,
    aiSessionReady,
    aiSessionError,
    onRetryAiSession,
    onStartNewSession,
    aiSources,
    canSearch,
    err,
    hasItems,
    attachments,
    loading,
    onApplyPrefix,
    onAskAi,
    onCopyAiAnswer,
    deletingAttachment,
    onDeleteAttachment,
    onClearAttachments,
    onRequestUpload,
    onToggleAi,
    onUploadDocument,
    onQueryChange,
    onYearRangeChange,
    prefixButtonClass,
    query,
    searchInputClass,
    searchInputRef,
    uploadDocumentsLoading,
    uploadDocumentsReady,
    yearRange,
  } = props;

  const [yearFrom, yearTo] = yearRange;
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const yearInputClass = `${prefixButtonClass} w-24 appearance-none text-center outline-none`;
  const attachmentInFlight = ["uploading", "pending", "parsing", "chunking", "embedding"].includes(aiDocumentStatus);
  const showWorking = aiLoading || attachmentInFlight;
  const askDisabled = !aiSessionReady || clearingAttachments || aiLoading || attachmentInFlight || query.trim().length === 0;

  function handleAsk(): void {
    setAttachmentsOpen(false);
    onAskAi();
  }

  async function handleCopyAnswer(): Promise<void> {
    try {
      await onCopyAiAnswer();
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
    window.setTimeout(() => setCopyStatus("idle"), 1800);
  }

  return (
    <>
      <input
        aria-label={aiEnabled ? "Ask the TRR knowledge base" : "Search TRR publications"}
        ref={searchInputRef}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (!aiEnabled || event.key !== "Enter" || event.nativeEvent.isComposing || askDisabled) return;
          event.preventDefault();
          handleAsk();
        }}
        placeholder={aiEnabled ? "Ask the knowledge base..." : "Search paper title... (a:, aff:, c:)"}
        className={searchInputClass}
      />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-2 pr-1">
          <ToggleSwitch checked={aiEnabled} onChange={(enabled) => {
            setAttachmentsOpen(false);
            onToggleAi(enabled);
          }} />
          <span
            className={`inline-flex items-center gap-1 text-sm font-medium transition-colors duration-300 ${
              aiEnabled ? "text-green-500" : "text-gray-500"
            }`}
          >
            <BiSolidZap aria-hidden="true" size={16} />
            AI
          </span>
        </div>

        {aiEnabled ? (
          <div key="ai" className="mode-panel-enter flex flex-wrap items-center gap-2">
            {uploadDocumentsReady ? (
              <label className={`${prefixButtonClass} inline-flex cursor-pointer items-center gap-2`}>
                <FiUpload aria-hidden="true" size={15} />
                <span>Upload documents</span>
                <input
                  type="file"
                  className="sr-only"
                  accept=".pdf,.txt,.md,.html,.htm,.docx"
                  multiple
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    if (files.length > 0) onUploadDocument(files);
                  }}
                />
              </label>
            ) : (
              <button
                type="button"
                className={`${prefixButtonClass} inline-flex items-center gap-2 disabled:cursor-wait disabled:opacity-50`}
                disabled={uploadDocumentsLoading}
                onClick={onRequestUpload}
              >
                <FiUpload aria-hidden="true" size={15} />
                <span>{uploadDocumentsLoading ? "Preparing upload..." : "Upload documents"}</span>
              </button>
            )}
            {uploadDocumentsReady && (
              <button
                type="button"
                className={prefixButtonClass}
                aria-expanded={attachmentsOpen}
                aria-controls="attachment-list"
                onClick={() => setAttachmentsOpen((open) => !open)}
              >
                <span aria-hidden="true">{attachmentsOpen ? "▾" : "▸"} </span>
                Attachments ({attachments.length})
              </button>
            )}
            {attachments.length > 0 ? (
              <button
                type="button"
                className={`${prefixButtonClass} inline-flex items-center gap-2 disabled:cursor-wait disabled:opacity-50`}
                disabled={clearingAttachments || deletingAttachment !== null}
                onClick={onClearAttachments}
              >
                <FiTrash2 aria-hidden="true" size={15} />
                <span>{clearingAttachments ? "Clearing..." : "Clear attachments"}</span>
              </button>
            ) : null}
            <button
              type="button"
              className={`${prefixButtonClass} inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50`}
              disabled={askDisabled}
              onClick={handleAsk}
            >
              <FiSend aria-hidden="true" size={15} />
              ask
            </button>
            {!aiSessionReady && (aiSessionError ? (
              <>
                <button type="button" disabled={clearingAttachments || deletingAttachment !== null} className={prefixButtonClass} onClick={onRetryAiSession}>Retry AI setup</button>
                {onStartNewSession && (
                  <button type="button" disabled={clearingAttachments || deletingAttachment !== null} className={prefixButtonClass} onClick={onStartNewSession}>Start new session</button>
                )}
              </>
            ) : <span role="status" className="text-sm text-gray-500">Preparing AI...</span>)}
            {aiDocumentStatus ? (
              <span className="text-sm text-gray-500">{aiDocumentStatus}</span>
            ) : null}
          </div>
        ) : (
          <div key="filters" className="mode-panel-enter flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="From year"
                placeholder="YYYY"
                value={yearFrom}
                onChange={(event) => onYearRangeChange([event.target.value.replace(/\D/g, "").slice(0, 4), yearTo])}
                className={yearInputClass}
              />
              <span className="text-sm text-gray-500">to</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="To year"
                placeholder="YYYY"
                value={yearTo}
                onChange={(event) => onYearRangeChange([yearFrom, event.target.value.replace(/\D/g, "").slice(0, 4)])}
                className={yearInputClass}
              />
              {(yearFrom || yearTo) ? (
                <button type="button" className={prefixButtonClass} onClick={() => onYearRangeChange(["", ""])}>
                  clear
                </button>
              ) : null}
            </div>
            <button type="button" className={prefixButtonClass} onClick={() => onApplyPrefix("a:")}>
              author
            </button>
            <button type="button" className={prefixButtonClass} onClick={() => onApplyPrefix("aff:")}>
              affiliation
            </button>
            <button type="button" className={prefixButtonClass} onClick={() => onApplyPrefix("c:")}>
              country
            </button>
          </div>
        )}
      </div>

      {aiEnabled && uploadDocumentsReady && (
        <div id="attachment-list" hidden={!attachmentsOpen} className="mt-2 w-full max-w-[30rem] rounded-md border border-foreground/25 bg-background text-sm text-foreground shadow-lg">
          {attachments.length ? (
            <ul aria-label="Uploaded attachments">
              {attachments.map(({ id, filename, size }, index) => (
                <li key={id ?? index} className="grid grid-cols-[minmax(0,1fr)_auto_1.5rem] items-center gap-3 px-3 py-2 even:bg-foreground/5">
                  <span className="min-w-0 truncate" title={filename}>{filename}</span>
                  <span className="text-right text-xs tabular-nums">
                    {size === null ? "Size unavailable" : formatFileSize(size)}
                  </span>
                  {id && (
                    <button
                      type="button"
                      className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center text-lg leading-none text-foreground/70 hover:text-foreground disabled:cursor-default disabled:opacity-50"
                      aria-label={`Delete ${filename}`}
                      disabled={clearingAttachments || deletingAttachment !== null}
                      onClick={() => onDeleteAttachment(id)}
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="p-3">No attachments yet.</p>}
        </div>
      )}

      <div className="mt-3 min-h-6">
        {aiEnabled ? (
          <>
            {showWorking && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <BeatLoader color="var(--color-green-500)" size={8} speedMultiplier={0.85} />
                <span>Working...</span>
              </div>
            )}
            {aiError && <span role="alert" className="whitespace-pre-wrap text-red-600">{aiError}</span>}
            {aiAnswer ? (
              <div className="mt-2 rounded-xl border border-gray-200 p-3 text-sm leading-6 dark:border-gray-700">
                <div className="mb-2 flex justify-end">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:border-gray-500 dark:text-gray-100 dark:hover:bg-gray-800"
                    aria-label="Copy AI answer"
                    title="Copy AI answer"
                    onClick={() => void handleCopyAnswer()}
                  >
                    <FaRegCopy size={14} aria-hidden="true" />
                    <span>{copyStatus === "copied" ? "Copied" : copyStatus === "failed" ? "Copy failed" : "Copy"}</span>
                  </button>
                </div>
                <MarkdownAnswer
                  sources={aiSources}
                  tail={aiLoading ? <span className="ml-0.5 animate-pulse">▍</span> : undefined}
                  text={aiAnswer}
                />
              </div>
            ) : null}
          </>
        ) : (
          <>
            {loading && <span>Searching...</span>}
            {err && <span className="text-red-600">{err}</span>}
            {!loading && !err && canSearch && !hasItems && <span>No results.</span>}
          </>
        )}
      </div>
    </>
  );
}
