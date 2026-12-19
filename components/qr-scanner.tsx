'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  FileImage,
  Loader2,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { ToolEmptyState, ToolVerdictBanner, ToolWhatToDo } from '@/components/tool-modal';
import { analyzeUpi } from '@/lib/phishing/upi';
import { defangForHistory, formatInrAmount, recordHistoryEntry } from '@/hooks/use-history';

const ACCEPTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const QR_EMPTY_STATE =
  'Your decoded QR payload will appear here: hidden website URLs, UPI payment details, or dangerous links.';

interface QRScannerProps {
  onUrlDetected: (payload: string) => void;
  onClear?: () => void;
}

export function QRScanner({ onUrlDetected, onClear }: QRScannerProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const objectUrl = useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [payload, setPayload] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [decoding, setDecoding] = useState(false);

  const clear = useCallback(() => {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }
    setPreviewUrl(null);
    setPayload(null);
    setError(null);
    setDecoding(false);
    onClear?.();
    if (fileInput.current) fileInput.current.value = '';
  }, [onClear]);

  const decodeFile = useCallback(
    (file: File) => {
      setError(null);
      setPayload(null);
      onClear?.();

      if (!ACCEPTED_TYPES.has(file.type)) {
        setError('Use a PNG, JPEG, or WebP image.');
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError('That image is larger than 5 MB.');
        return;
      }

      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      const imageUrl = URL.createObjectURL(file);
      objectUrl.current = imageUrl;
      setPreviewUrl(imageUrl);
      setDecoding(true);

      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) {
          setError('This browser could not prepare the image for local decoding.');
          setDecoding(false);
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        setDecoding(false);

        if (!decoded?.data) {
          setError('No readable QR code was found in that image.');
          return;
        }

        setPayload(decoded.data);
        if (/^https?:\/\//i.test(decoded.data)) {
          onUrlDetected(decoded.data);
        } else if (decoded.data.toLowerCase().startsWith('upi://pay')) {
          const parsedUpi = analyzeUpi(decoded.data);
          if (parsedUpi) {
            const amt = parsedUpi.amount ? ` · ₹${formatInrAmount(parsedUpi.amount)}` : '';
            recordHistoryEntry({
              tool: 'qr',
              summary: `QR UPI · ${defangForHistory(parsedUpi.vpa || 'payment request', 72)}${amt}`,
              score: parsedUpi.score,
              verdict: parsedUpi.verdict,
            });
          }
        } else if (/^(javascript:|data:|file:)/i.test(decoded.data)) {
          recordHistoryEntry({
            tool: 'qr',
            summary: 'QR payload · Blocked unsafe scheme',
            score: 95,
            verdict: 'high-risk',
          });
        } else {
          recordHistoryEntry({
            tool: 'qr',
            summary: 'QR text payload (no link or UPI detected)',
            score: null,
            verdict: 'safe',
            verdictLabel: 'Plain text',
          });
        }
      };
      image.onerror = () => {
        setDecoding(false);
        setError('That image could not be opened.');
      };
      image.src = imageUrl;
    },
    [onClear, onUrlDetected],
  );

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = Array.from(event.clipboardData?.items ?? []);
      const imageItem = items.find((item) => ACCEPTED_TYPES.has(item.type));
      const file = imageItem?.getAsFile();
      if (file) {
        event.preventDefault();
        decodeFile(file);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, [decodeFile]);

  const isUpi = payload?.toLowerCase().startsWith('upi://pay') ?? false;
  const isHttp = payload ? /^https?:\/\//i.test(payload) : false;
  const isDangerous = payload ? /^(javascript:|data:|file:)/i.test(payload) : false;
  const upiAnalysis = isUpi && payload ? analyzeUpi(payload) : null;

  return (
    <div className="w-full text-left">
      <p className="text-sm font-medium text-[var(--pl-text-main)]">QR screenshot or image</p>
      <p className="mt-1 text-xs leading-5 text-[var(--pl-text-body)]">
        Upload a PNG, JPEG, or WebP screenshot, drag and drop it here, or press Ctrl + V.
      </p>

      <div
        className={`mt-3 rounded-xl border bg-[var(--pl-panel-bg)] p-4 transition-colors ${
          dragging ? 'border-[var(--pl-accent)] bg-[#4ADE80]/[0.06]' : 'border-white/[0.1]'
        }`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) decodeFile(file);
        }}
      >
        <div className="flex flex-col items-center text-center">
          {previewUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[var(--pl-subpanel-bg)] p-2">
              <img src={previewUrl} alt="Selected QR code" className="h-36 w-36 object-contain" />
              <button
                type="button"
                onClick={clear}
                aria-label="Clear QR image"
                className="absolute right-2.5 top-2.5 rounded-lg bg-[#0A0E0C]/90 p-1.5 text-[var(--pl-text-main)] transition-colors hover:bg-[#FF6B5E]/20 hover:text-[#FF7E73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-modal-autofocus
              onClick={() => fileInput.current?.click()}
              className="group flex w-full flex-col items-center rounded-xl border border-dashed border-white/[0.14] px-5 py-8 transition-colors hover:border-[#4ADE80]/60 hover:bg-[var(--pl-subpanel-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] bg-[var(--pl-subpanel-bg)] text-[var(--pl-accent)]">
                <UploadCloud className="h-5 w-5" strokeWidth={1.7} />
              </span>
              <span className="mt-3.5 text-sm font-medium text-[var(--pl-text-main)]">
                Click to upload or drop a QR image
              </span>
              <span className="mt-1 text-xs text-[var(--pl-text-body)]">
                PNG, JPEG, or WebP up to 5 MB
              </span>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[var(--pl-subpanel-bg)] px-2.5 py-1 font-mono text-[11px] text-[var(--pl-text-body)]">
                <ClipboardPaste className="h-3.5 w-3.5 text-[var(--pl-accent)]" strokeWidth={1.7} />
                Ctrl + V paste supported
              </span>
            </button>
          )}

          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) decodeFile(file);
            }}
          />

          {previewUrl && (
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[var(--pl-subpanel-bg)] px-3 text-xs font-medium text-[var(--pl-text-main)] transition-colors hover:border-[#4ADE80]/50 hover:text-[var(--pl-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
              >
                <FileImage className="h-3.5 w-3.5" strokeWidth={1.7} />
                Choose another
              </button>
              <button
                type="button"
                onClick={clear}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[var(--pl-subpanel-bg)] px-3 text-xs font-medium text-[var(--pl-text-body)] transition-colors hover:border-[#FF6B5E]/40 hover:text-[#FF7E73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pl-accent)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                Clear
              </button>
            </div>
          )}

          {decoding && (
            <p className="mt-3 flex items-center gap-2 text-xs text-[var(--pl-text-body)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--pl-accent)]" />
              Reading QR payload locally...
            </p>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.1] px-3.5 py-3 text-sm text-[#FF7E73]"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{error}</span>
        </div>
      )}

      {!payload && !error && !decoding && <ToolEmptyState text={QR_EMPTY_STATE} />}

      {payload && (
        <div className="animate-page-in mt-5 space-y-4">
          <div className="rounded-xl border border-white/[0.08] bg-[var(--pl-panel-bg)] p-4 text-left">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pl-accent)]">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
              Decoded payload (non-clickable)
            </div>
            <pre className="mt-2.5 max-w-full whitespace-pre-wrap break-all rounded-lg border border-white/[0.08] bg-[var(--pl-subpanel-bg)] p-3 font-mono text-xs leading-5 text-[var(--pl-text-main)]">
              {payload}
            </pre>
            {isHttp && (
              <p className="mt-2.5 text-xs text-[var(--pl-text-body)]">
                This HTTP(S) payload is being checked by the phishing heuristic engine below.
              </p>
            )}
          </div>

          {isUpi && upiAnalysis && (
            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[var(--pl-panel-bg)] text-left">
              <ToolVerdictBanner
                verdict={upiAnalysis.verdict}
                score={upiAnalysis.score}
                subject={upiAnalysis.vpa || payload}
              />
              <dl className="grid grid-cols-1 gap-3 border-b border-white/[0.08] bg-[var(--pl-subpanel-bg)]/60 p-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">Payee VPA</dt>
                  <dd className="mt-1 break-all font-mono text-[13px] text-[var(--pl-text-main)]">
                    {upiAnalysis.vpa || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">Payee name</dt>
                  <dd className="mt-1 break-words text-[13px] text-[var(--pl-text-main)]">
                    {upiAnalysis.payeeName || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] text-[var(--pl-text-body)]">
                    Pre-filled amount
                  </dt>
                  <dd className="mt-1 font-mono text-[13px] font-semibold text-[var(--pl-text-main)] tabular-nums">
                    {upiAnalysis.amount ? `₹${formatInrAmount(upiAnalysis.amount)}` : 'None'}
                  </dd>
                </div>
              </dl>
              {upiAnalysis.checks.some((c) => c.status !== 'pass') && (
                <ul className="space-y-2 p-4">
                  {upiAnalysis.checks
                    .filter((c) => c.status !== 'pass')
                    .map((c) => (
                      <li key={c.id} className="flex items-start gap-2 text-xs text-[#FF7E73]">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                        <span>{c.explanation}</span>
                      </li>
                    ))}
                </ul>
              )}
              <ToolWhatToDo verdict={upiAnalysis.verdict} context="upi" />
            </div>
          )}

          {isDangerous && (
            <div className="rounded-xl border border-[#FF6B5E]/35 bg-[#FF6B5E]/[0.1] p-4 text-sm text-[#FF7E73]">
              Dangerous scheme detected. Do not open or paste this payload into a browser.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
