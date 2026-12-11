import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Download,
  Printer,
  RotateCcw,
  Square,
} from 'lucide-react';
import { exportBoxStickersToPdf } from '../lib/exportPdf';
import {
  DEFAULT_INSTANSI_STICKER,
  KOTA_BATU_LOGO_PATH,
  type ArchiveRecord,
  type BoxStickerItem,
} from '../types/archive';

interface BoxStickerViewProps {
  archives: ArchiveRecord[];
  canEdit: boolean;
  onMarkArchivesPrinted: (archiveIds: string[], printed: boolean) => Promise<void>;
}

interface CustomBoxOverrides {
  nomorArsipLabel?: string;
  tahunLabel?: string;
  boxLabel?: string;
}

const INSTANSI_PRESETS = [
  {
    label: 'Distan KP Kota Batu',
    value: 'DINAS PERTANIAN DAN\nKETAHANAN PANGAN\nKOTA BATU',
  },
  {
    label: 'Dinas Pertanian & Kehutanan',
    value: 'DINAS PERTANIAN DAN\nKEHUTANAN\nKOTA BATU',
  },
];

export function BoxStickerView({
  archives,
  canEdit,
  onMarkArchivesPrinted,
}: BoxStickerViewProps) {
  const [instansiText, setInstansiText] = useState(DEFAULT_INSTANSI_STICKER);
  const [layoutMode, setLayoutMode] = useState<'2-per-page' | '4-per-page'>('2-per-page');
  const [autoMarkPrinted, setAutoMarkPrinted] = useState(true);
  const [filterBoxStatus, setFilterBoxStatus] = useState<'all' | 'printed' | 'unprinted'>('all');
  const [selectedBoxes, setSelectedBoxes] = useState<number[]>([]);
  const [overrides, setOverrides] = useState<Record<number, CustomBoxOverrides>>({});
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const groupedBoxes = useMemo<BoxStickerItem[]>(() => {
    const map = new Map<number, ArchiveRecord[]>();
    for (const a of archives) {
      const list = map.get(a.nomorBoks) ?? [];
      list.push(a);
      map.set(a.nomorBoks, list);
    }

    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([nomorBoks, items]) => {
        const sortedNums = items.map((i) => i.nomorTetap).sort((x, y) => x - y);
        const minNum = sortedNums[0];
        const maxNum = sortedNums[sortedNums.length - 1];
        const defaultNomorLabel = minNum === maxNum ? String(minNum) : `${minNum} - ${maxNum}`;

        const uniqueYears = Array.from(new Set(items.map((i) => i.tahun))).sort((x, y) => x - y);
        const defaultTahunLabel =
          uniqueYears.length === 1
            ? String(uniqueYears[0])
            : `${uniqueYears[0]} - ${uniqueYears[uniqueYears.length - 1]}`;

        const custom = overrides[nomorBoks] || {};
        const printedCount = items.filter((i) => Boolean(i.stikerBoxPrinted)).length;
        const dates = items
          .map((i) => i.stikerBoxPrintedAt || '')
          .filter(Boolean)
          .sort();

        return {
          nomorBoks,
          instansi: instansiText,
          nomorArsipLabel: custom.nomorArsipLabel ?? defaultNomorLabel,
          tahunLabel: custom.tahunLabel ?? defaultTahunLabel,
          boxLabel: custom.boxLabel ?? String(nomorBoks),
          archiveIds: items.map((i) => i.id),
          totalBerkas: items.length,
          printedCount,
          lastPrintedAt: dates[dates.length - 1],
        };
      });
  }, [archives, instansiText, overrides]);

  const filteredBoxes = useMemo(() => {
    return groupedBoxes.filter((box) => {
      if (filterBoxStatus === 'printed') return box.printedCount === box.totalBerkas;
      if (filterBoxStatus === 'unprinted') return box.printedCount < box.totalBerkas;
      return true;
    });
  }, [groupedBoxes, filterBoxStatus]);

  useEffect(() => {
    if (selectedBoxes.length === 0 && groupedBoxes.length > 0) {
      setSelectedBoxes([groupedBoxes[0].nomorBoks]);
    }
  }, [groupedBoxes, selectedBoxes.length]);

  const stickersToPrint = useMemo(() => {
    const selectedSet = new Set(selectedBoxes);
    const matches = groupedBoxes.filter((b) => selectedSet.has(b.nomorBoks));
    return matches.length > 0 ? matches : groupedBoxes.slice(0, 1);
  }, [groupedBoxes, selectedBoxes]);

  const toggleBox = (nomorBoks: number) => {
    setSelectedBoxes((prev) =>
      prev.includes(nomorBoks) ? prev.filter((b) => b !== nomorBoks) : [...prev, nomorBoks],
    );
  };

  const toggleSelectAllFiltered = () => {
    const ids = filteredBoxes.map((b) => b.nomorBoks);
    const allChosen = ids.length > 0 && ids.every((id) => selectedBoxes.includes(id));
    if (allChosen) {
      setSelectedBoxes((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedBoxes((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  const updateBoxField = (
    nomorBoks: number,
    field: keyof CustomBoxOverrides,
    value: string,
  ) => {
    setOverrides((prev) => ({
      ...prev,
      [nomorBoks]: {
        ...prev[nomorBoks],
        [field]: value,
      },
    }));
  };

  const selectedArchiveIds = useMemo(
    () => stickersToPrint.flatMap((s) => s.archiveIds),
    [stickersToPrint],
  );

  const handlePrintDirect = async () => {
    if (canEdit && autoMarkPrinted && selectedArchiveIds.length > 0) {
      setUpdatingStatus(true);
      try {
        await onMarkArchivesPrinted(selectedArchiveIds, true);
      } finally {
        setUpdatingStatus(false);
      }
    }
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const handleExportPdf = async () => {
    if (stickersToPrint.length === 0) return;
    setExportingPdf(true);
    try {
      await exportBoxStickersToPdf(stickersToPrint, layoutMode);
      if (canEdit && autoMarkPrinted && selectedArchiveIds.length > 0) {
        await onMarkArchivesPrinted(selectedArchiveIds, true);
      }
    } finally {
      setExportingPdf(false);
    }
  };

  const handleManualStatusUpdate = async (printed: boolean) => {
    if (!canEdit || selectedArchiveIds.length === 0) return;
    setUpdatingStatus(true);
    try {
      await onMarkArchivesPrinted(selectedArchiveIds, printed);
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (archives.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
        <p className="text-base font-bold text-slate-900">Belum Ada Data Arsip untuk Stiker Box</p>
        <p className="mt-1.5 text-sm text-slate-500">
          Tambahkan data arsip terlebih dahulu agar sistem dapat membuat stiker per nomor box secara
          otomatis.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Configuration & Box Selector Panel (Hidden on Print) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 no-print">
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Pengaturan Stiker Box Arsip</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Nama instansi, nomor arsip, tahun, dan nomor box dapat disesuaikan sebelum dicetak.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Nama Instansi (Tengah Atas Stiker)
              </label>
              <div className="flex items-center gap-1">
                {INSTANSI_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setInstansiText(preset.value)}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              value={instansiText}
              onChange={(e) => setInstansiText(e.target.value)}
              placeholder={'DINAS PERTANIAN DAN\nKETAHANAN PANGAN\nKOTA BATU'}
              className="w-full p-3 rounded-xl border border-slate-300 text-sm font-semibold uppercase tracking-wide focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ukuran / Tata Letak Cetak
              </label>
              <select
                value={layoutMode}
                onChange={(e) => setLayoutMode(e.target.value as '2-per-page' | '4-per-page')}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value="2-per-page">Besar (2 Stiker per Halaman A4)</option>
                <option value="4-per-page">Sedang (4 Stiker per Halaman A4)</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoMarkPrinted}
                  onChange={(e) => setAutoMarkPrinted(e.target.checked)}
                  className="w-4 h-4 accent-emerald-800 rounded"
                />
                <span>Otomatis tandai arsip sudah cetak stiker</span>
              </label>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handlePrintDirect()}
              disabled={updatingStatus || stickersToPrint.length === 0}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Langsung Stiker ({stickersToPrint.length} Box)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportPdf()}
              disabled={exportingPdf || stickersToPrint.length === 0}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{exportingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF Stiker'}</span>
            </button>
          </div>

          {canEdit && selectedArchiveIds.length > 0 && (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 font-mono tabular-nums">
                {selectedArchiveIds.length} arsip pada box terpilih
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleManualStatusUpdate(true)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tandai Sudah Cetak</span>
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleManualStatusUpdate(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Box Selection List & Per-Box Overrides */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Daftar Box Arsip ({groupedBoxes.length} Box)
              </h3>
              <p className="text-xs text-slate-500">
                Pilih satu atau lebih box untuk dicetak dan ubah angka label jika diperlukan.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-medium">
              {(['all', 'unprinted', 'printed'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilterBoxStatus(status)}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    filterBoxStatus === status
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'all'
                    ? 'Semua'
                    : status === 'unprinted'
                      ? 'Belum Cetak'
                      : 'Sudah Cetak'}
                </button>
              ))}
            </div>
          </div>

          <div className="py-2.5 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="font-semibold text-emerald-800 hover:underline cursor-pointer"
            >
              Pilih / Batalkan Semua Box Tampil ({filteredBoxes.length})
            </button>
            <span className="text-slate-500 font-mono tabular-nums">
              {selectedBoxes.length} box dipilih
            </span>
          </div>

          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {filteredBoxes.map((box) => {
              const isSelected = selectedBoxes.includes(box.nomorBoks);
              const allPrinted = box.printedCount === box.totalBerkas;
              const partialPrinted = box.printedCount > 0 && box.printedCount < box.totalBerkas;

              return (
                <div
                  key={box.nomorBoks}
                  className={`p-3.5 rounded-xl border transition-colors space-y-2.5 ${
                    isSelected ? 'border-emerald-800 bg-emerald-50/30' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleBox(box.nomorBoks)}
                      className="flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-emerald-800 shrink-0" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                      <div>
                        <p className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                          Box {box.boxLabel} · No. Arsip {box.nomorArsipLabel}
                        </p>
                        <p className="text-xs text-slate-500">
                          {box.totalBerkas} berkas · Tahun {box.tahunLabel}
                        </p>
                      </div>
                    </button>

                    <div className="text-right text-xs">
                      <p
                        className={`font-semibold ${
                          allPrinted
                            ? 'text-emerald-800'
                            : partialPrinted
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }`}
                      >
                        {allPrinted
                          ? 'Stiker Sudah Dicetak'
                          : partialPrinted
                            ? `Sebagian (${box.printedCount}/${box.totalBerkas})`
                            : 'Belum Dicetak'}
                      </p>
                      {box.lastPrintedAt && (
                        <p className="text-[11px] text-slate-400 font-mono">
                          Terakhir: {box.lastPrintedAt}
                        </p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                          Nomor Arsip Tengah
                        </label>
                        <input
                          type="text"
                          value={box.nomorArsipLabel}
                          onChange={(e) =>
                            updateBoxField(box.nomorBoks, 'nomorArsipLabel', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                          Tahun (Kiri Bawah)
                        </label>
                        <input
                          type="text"
                          value={box.tahunLabel}
                          onChange={(e) =>
                            updateBoxField(box.nomorBoks, 'tahunLabel', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                          No. Box (Kanan Bawah)
                        </label>
                        <input
                          type="text"
                          value={box.boxLabel}
                          onChange={(e) =>
                            updateBoxField(box.nomorBoks, 'boxLabel', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Print-Faithful Sticker Preview & Print Surface */}
      <div className="space-y-3">
        <div className="flex items-center justify-between no-print">
          <h3 className="text-base font-bold text-slate-900">
            Pratinjau Cetak Stiker Box ({stickersToPrint.length} Stiker)
          </h3>
          <p className="text-xs text-slate-500">
            Garis tepi ganda · Logo Kota Batu di pojok kiri atas · Siap cetak langsung
          </p>
        </div>

        <div
          className={`print-surface grid gap-6 ${
            layoutMode === '4-per-page'
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 max-w-2xl mx-auto'
          }`}
        >
          {stickersToPrint.map((sticker) => {
            const instansiLines = sticker.instansi
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean);

            return (
              <div
                key={sticker.nomorBoks}
                className="sticker-card-print bg-white border-[3px] border-slate-900 p-1.5 shadow-xs"
              >
                <div
                  className={`border-[1.5px] border-slate-900 flex flex-col justify-between bg-white text-slate-950 ${
                    layoutMode === '2-per-page'
                      ? 'p-5 sm:p-7 min-h-[300px] sm:min-h-[340px]'
                      : 'p-4 sm:p-5 min-h-[235px]'
                  }`}
                >
                  {/* Top Row: Top-Left Logo Kota Batu + Top-Center Instansi */}
                  <div className="flex items-start gap-3 sm:gap-5">
                    <div
                      className={`shrink-0 flex items-center justify-center ${
                        layoutMode === '2-per-page' ? 'w-16 h-20 sm:w-20 sm:h-24' : 'w-14 h-16'
                      }`}
                    >
                      {!logoError ? (
                        <img
                          src={KOTA_BATU_LOGO_PATH}
                          alt="Logo Kota Batu"
                          referrerPolicy="no-referrer"
                          onError={() => setLogoError(true)}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="w-full h-full border border-slate-400 flex items-center justify-center text-[10px] font-bold text-center">
                          KOTA BATU
                        </div>
                      )}
                    </div>

                    <div className="flex-1 text-center pt-1 pr-4 sm:pr-8">
                      {(instansiLines.length > 0
                        ? instansiLines
                        : ['DINAS PERTANIAN DAN', 'KETAHANAN PANGAN', 'KOTA BATU']
                      ).map((line, idx) => (
                        <p
                          key={idx}
                          className={`font-extrabold uppercase leading-tight tracking-wide text-slate-950 ${
                            layoutMode === '2-per-page'
                              ? 'text-base sm:text-xl'
                              : 'text-sm sm:text-base'
                          }`}
                        >
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* Center Large: Archive Number / Range */}
                  <div className="my-4 sm:my-6 text-center">
                    <p
                      className={`font-extrabold tracking-tight text-slate-950 font-sans tabular-nums ${
                        layoutMode === '2-per-page'
                          ? 'text-5xl sm:text-6xl'
                          : 'text-4xl sm:text-5xl'
                      }`}
                    >
                      {sticker.nomorArsipLabel}
                    </p>
                  </div>

                  {/* Bottom Row: Bottom-Left Year & Bottom-Right Box Number */}
                  <div className="flex items-end justify-between gap-4 pt-2">
                    <p
                      className={`font-extrabold text-slate-950 tabular-nums ${
                        layoutMode === '2-per-page' ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                      }`}
                    >
                      {sticker.tahunLabel}
                    </p>
                    <p
                      className={`font-extrabold text-slate-950 tabular-nums ${
                        layoutMode === '2-per-page' ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                      }`}
                    >
                      {sticker.boxLabel}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
