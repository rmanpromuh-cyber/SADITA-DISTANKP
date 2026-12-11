import { useEffect, useState } from 'react';
import { Download, FileText, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { apiClient } from '../lib/api';
import type { ArchiveAttachment, ArchiveRecord } from '../types/archive';

interface AttachmentViewerModalProps {
  archive: ArchiveRecord | null;
  onClose: () => void;
}

export function AttachmentViewerModal({ archive, onClose }: AttachmentViewerModalProps) {
  const [loading, setLoading] = useState(false);
  const [attachment, setAttachment] = useState<ArchiveAttachment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!archive) {
      setAttachment(null);
      setError(null);
      setZoom(1);
      setRotation(0);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setZoom(1);
    setRotation(0);

    const load = async () => {
      try {
        const res = await apiClient.getAttachment(archive.id);
        if (cancelled) return;
        setAttachment(res.attachment);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat lampiran.');
        setAttachment(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [archive]);

  if (!archive) return null;

  const isPdf = attachment?.mimeType === 'application/pdf';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Lampiran Arsip"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-lg">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">
              Lampiran Arsip No. Tetap {archive.nomorTetap} · Boks {archive.nomorBoks}
            </h3>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {archive.attachmentName || archive.indeks}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {attachment && !isPdf && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                  title="Perkecil"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                  title="Perbesar"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                  title="Putar 90°"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </>
            )}
            {attachment && (
              <a
                href={attachment.dataUrl}
                download={attachment.fileName}
                className="min-h-[40px] px-3 rounded-lg bg-emerald-800 text-white hover:bg-emerald-900 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Unduh</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 flex items-center justify-center min-h-[320px]">
          {loading && <p className="text-sm text-slate-600">Memuat hasil scan/foto arsip...</p>}
          {!loading && error && (
            <div className="max-w-md text-center bg-white border border-slate-200 rounded-xl p-5">
              <FileText className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm text-slate-700">{error}</p>
            </div>
          )}
          {!loading && attachment && isPdf && (
            <iframe
              src={attachment.dataUrl}
              title={attachment.fileName}
              className="w-full h-[70vh] rounded-lg border border-slate-300 bg-white"
            />
          )}
          {!loading && attachment && !isPdf && (
            <div className="overflow-auto max-w-full max-h-[72vh] flex items-center justify-center">
              <img
                src={attachment.dataUrl}
                alt={attachment.fileName}
                referrerPolicy="no-referrer"
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transition: 'transform 150ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="max-w-full max-h-[68vh] object-contain rounded-lg shadow-sm bg-white"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
