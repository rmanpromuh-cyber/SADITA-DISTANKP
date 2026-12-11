import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, FileUp, Trash2, X } from 'lucide-react';
import { compressArchiveAttachment, type CompressedAttachmentResult } from '../lib/imageCompression';
import {
  ARCHIVE_LIMITS,
  clampNumber,
  DEFAULT_KODE_PRESETS,
  sanitizeText,
  SKKAD_OPTIONS,
  STATUS_OPTIONS,
  TINGKAT_OPTIONS,
  todayIsoDate,
} from '../lib/validation';
import {
  STATUS_PENYERAHAN_LABELS,
  type ArchiveCodeRecord,
  type ArchiveRecord,
  type SkkadLevel,
  type StatusPenyerahan,
  type TingkatPerkembangan,
} from '../types/archive';

export interface ArchiveFormPayload {
  nomorTetap: number;
  nomorBoks: number;
  kode: string;
  indeks: string;
  uraianMasalah: string;
  tahun: number;
  jumlah: string;
  tingkatPerkembangan: TingkatPerkembangan;
  skkad: SkkadLevel;
  instansiHeader: string;
  statusPenyerahan: StatusPenyerahan;
  stikerBoxPrinted: boolean;
  stikerBoxPrintedAt: string;
  newAttachment: CompressedAttachmentResult | null;
  removeExistingAttachment: boolean;
}

interface ArchiveFormModalProps {
  open: boolean;
  editingArchive: ArchiveRecord | null;
  suggestedNomorTetap: number;
  suggestedNomorBoks: number;
  archiveCodes: ArchiveCodeRecord[];
  onClose: () => void;
  onSave: (payload: ArchiveFormPayload, editingId?: string) => Promise<void>;
}

export function ArchiveFormModal({
  open,
  editingArchive,
  suggestedNomorTetap,
  suggestedNomorBoks,
  archiveCodes,
  onClose,
  onSave,
}: ArchiveFormModalProps) {
  const [nomorTetap, setNomorTetap] = useState(1);
  const [nomorBoks, setNomorBoks] = useState(1);
  const [kode, setKode] = useState('027');
  const [indeks, setIndeks] = useState('Pengadaan');
  const [uraianMasalah, setUraianMasalah] = useState('');
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [jumlah, setJumlah] = useState('1 berkas');
  const [tingkatPerkembangan, setTingkatPerkembangan] = useState<TingkatPerkembangan>('Asli');
  const [skkad, setSkkad] = useState<SkkadLevel>('Terbatas');
  const [instansiHeader, setInstansiHeader] = useState(
    'DINAS PERTANIAN DAN KETAHANAN PANGAN KOTA BATU',
  );
  const [statusPenyerahan, setStatusPenyerahan] = useState<StatusPenyerahan>('record_center');
  const [stikerBoxPrinted, setStikerBoxPrinted] = useState(false);
  const [stikerBoxPrintedAt, setStikerBoxPrintedAt] = useState('');

  const [newAttachment, setNewAttachment] = useState<CompressedAttachmentResult | null>(null);
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activePresets =
    archiveCodes.filter((c) => c.aktif).length > 0
      ? archiveCodes
          .filter((c) => c.aktif)
          .map((c) => ({ kode: c.kode, indeks: c.indeks }))
      : DEFAULT_KODE_PRESETS.map((c) => ({ kode: c.kode, indeks: c.indeks }));

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setNewAttachment(null);
    setRemoveExistingAttachment(false);

    if (editingArchive) {
      setNomorTetap(editingArchive.nomorTetap);
      setNomorBoks(editingArchive.nomorBoks);
      setKode(editingArchive.kode);
      setIndeks(editingArchive.indeks);
      setUraianMasalah(editingArchive.uraianMasalah);
      setTahun(editingArchive.tahun);
      setJumlah(editingArchive.jumlah);
      setTingkatPerkembangan(editingArchive.tingkatPerkembangan);
      setSkkad(editingArchive.skkad);
      setInstansiHeader(editingArchive.instansiHeader);
      setStatusPenyerahan(editingArchive.statusPenyerahan);
      setStikerBoxPrinted(Boolean(editingArchive.stikerBoxPrinted));
      setStikerBoxPrintedAt(editingArchive.stikerBoxPrintedAt || '');
    } else {
      setNomorTetap(suggestedNomorTetap);
      setNomorBoks(suggestedNomorBoks);
      const defaultPreset = activePresets[0];
      setKode(defaultPreset?.kode || '027');
      setIndeks(defaultPreset?.indeks || 'Pengadaan');
      setUraianMasalah('');
      setTahun(new Date().getFullYear());
      setJumlah('1 berkas');
      setTingkatPerkembangan('Asli');
      setSkkad('Terbatas');
      setInstansiHeader('DINAS PERTANIAN DAN KETAHANAN PANGAN KOTA BATU');
      setStatusPenyerahan('record_center');
      setStikerBoxPrinted(false);
      setStikerBoxPrintedAt('');
    }
  }, [open, editingArchive, suggestedNomorTetap, suggestedNomorBoks]);

  if (!open) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setCompressing(true);
    try {
      const compressed = await compressArchiveAttachment(file);
      setNewAttachment(compressed);
      setRemoveExistingAttachment(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses berkas scan/foto.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanKode = sanitizeText(kode, ARCHIVE_LIMITS.kodeMax);
    const cleanIndeks = sanitizeText(indeks, ARCHIVE_LIMITS.indeksMax);
    const cleanUraian = sanitizeText(uraianMasalah, ARCHIVE_LIMITS.uraianMax);
    const cleanJumlah = sanitizeText(jumlah, ARCHIVE_LIMITS.jumlahMax);
    const cleanInstansi = sanitizeText(instansiHeader, ARCHIVE_LIMITS.instansiMax);

    if (!cleanKode || !cleanIndeks || !cleanUraian || !cleanJumlah || !cleanInstansi) {
      setErrorMsg('Semua kolom wajib (Kode, Indeks, Uraian Masalah, Jumlah, Instansi) harus diisi.');
      return;
    }

    setSaving(true);
    try {
      const printDate = stikerBoxPrinted
        ? sanitizeText(stikerBoxPrintedAt || todayIsoDate(), ARCHIVE_LIMITS.dateMax)
        : '';

      await onSave(
        {
          nomorTetap: clampNumber(nomorTetap, 1, 999999, 1),
          nomorBoks: clampNumber(nomorBoks, 1, 999999, 1),
          kode: cleanKode,
          indeks: cleanIndeks,
          uraianMasalah: cleanUraian,
          tahun: clampNumber(tahun, 1945, 2100, new Date().getFullYear()),
          jumlah: cleanJumlah,
          tingkatPerkembangan,
          skkad,
          instansiHeader: cleanInstansi,
          statusPenyerahan,
          stikerBoxPrinted,
          stikerBoxPrintedAt: printDate,
          newAttachment,
          removeExistingAttachment,
        },
        editingArchive?.id,
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan arsip.');
    } finally {
      setSaving(false);
    }
  };

  const existingFileVisible =
    Boolean(editingArchive?.hasAttachment) && !removeExistingAttachment && !newAttachment;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={editingArchive ? 'Edit Data Arsip' : 'Input Data Arsip Baru'}
    >
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden shadow-lg">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingArchive ? 'Edit Data Arsip' : 'Input Data Arsip Baru'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lengkapi kolom standar Daftar Arsip serta lampiran foto/scan dan status stiker box.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">
              Pilih Cepat Kode Klasifikasi Arsip:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activePresets.map((preset) => {
                const isSelected = kode === preset.kode && indeks === preset.indeks;
                return (
                  <button
                    key={`${preset.kode}-${preset.indeks}`}
                    type="button"
                    onClick={() => {
                      setKode(preset.kode);
                      setIndeks(preset.indeks);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-800 text-white border-emerald-800'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset.kode} · {preset.indeks}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Tetap
              </label>
              <input
                type="number"
                min={1}
                max={999999}
                required
                value={nomorTetap}
                onChange={(e) => setNomorTetap(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Boks
              </label>
              <input
                type="number"
                min={1}
                max={999999}
                required
                value={nomorBoks}
                onChange={(e) => setNomorBoks(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kode Klasifikasi
              </label>
              <input
                type="text"
                required
                maxLength={ARCHIVE_LIMITS.kodeMax}
                value={kode}
                onChange={(e) => setKode(e.target.value)}
                placeholder="027"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tahun Arsip
              </label>
              <input
                type="number"
                min={1945}
                max={2100}
                required
                value={tahun}
                onChange={(e) => setTahun(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Indeks</label>
              <input
                type="text"
                required
                maxLength={ARCHIVE_LIMITS.indeksMax}
                value={indeks}
                onChange={(e) => setIndeks(e.target.value)}
                placeholder="Pengadaan"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Instansi / Unit Pengolah
              </label>
              <input
                type="text"
                required
                maxLength={ARCHIVE_LIMITS.instansiMax}
                value={instansiHeader}
                onChange={(e) => setInstansiHeader(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Uraian Masalah / Informasi Berkas
            </label>
            <textarea
              required
              rows={3}
              maxLength={ARCHIVE_LIMITS.uraianMax}
              value={uraianMasalah}
              onChange={(e) => setUraianMasalah(e.target.value)}
              placeholder="Contoh: Dokumen Kontrak Pekerjaan Pengadaan Rumah Kompos senilai Rp. ..."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah</label>
              <input
                type="text"
                required
                maxLength={ARCHIVE_LIMITS.jumlahMax}
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                placeholder="1 berkas"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tingkat Perkembangan
              </label>
              <select
                value={tingkatPerkembangan}
                onChange={(e) => setTingkatPerkembangan(e.target.value as TingkatPerkembangan)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {TINGKAT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SKKAD</label>
              <select
                value={skkad}
                onChange={(e) => setSkkad(e.target.value as SkkadLevel)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {SKKAD_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status Penyerahan Arsip
              </label>
              <select
                value={statusPenyerahan}
                onChange={(e) => setStatusPenyerahan(e.target.value as StatusPenyerahan)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_PENYERAHAN_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-center gap-2">
              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stikerBoxPrinted}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setStikerBoxPrinted(checked);
                    if (checked && !stikerBoxPrintedAt) {
                      setStikerBoxPrintedAt(todayIsoDate());
                    }
                  }}
                  className="w-4 h-4 accent-emerald-800 rounded"
                />
                <span>Stiker Box Sudah Dicetak</span>
              </label>
              {stikerBoxPrinted && (
                <div className="flex items-center gap-2 pl-6">
                  <span className="text-xs text-slate-500">Tanggal cetak:</span>
                  <input
                    type="date"
                    value={stikerBoxPrintedAt || todayIsoDate()}
                    onChange={(e) => setStikerBoxPrintedAt(e.target.value)}
                    className="px-2 py-1 text-xs rounded-lg border border-slate-300 bg-white font-mono"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Lampiran Hasil Scan / Foto Arsip
            </label>
            <div className="flex flex-wrap gap-2.5">
              <label className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 cursor-pointer">
                <Camera className="w-4 h-4 text-emerald-800" />
                <span>Ambil Foto Kamera</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <label className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 cursor-pointer">
                <FileUp className="w-4 h-4 text-emerald-800" />
                <span>Unggah Scan (Gambar / PDF)</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {compressing && (
              <p className="mt-2 text-xs text-emerald-800 font-medium">
                Mengompresi dan menyiapkan berkas lampiran...
              </p>
            )}

            {newAttachment && (
              <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-950 truncate">
                    Siap diunggah: {newAttachment.fileName}
                  </p>
                  <p className="text-xs text-emerald-800">
                    {Math.round(newAttachment.sizeBytes / 1024)} KB · {newAttachment.mimeType}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewAttachment(null)}
                  className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Batal</span>
                </button>
              </div>
            )}

            {existingFileVisible && (
              <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-700 truncate">
                  Lampiran tersimpan:{' '}
                  <span className="font-semibold">{editingArchive?.attachmentName}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setRemoveExistingAttachment(true)}
                  className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Lampiran</span>
                </button>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || compressing}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-sm font-semibold text-white cursor-pointer"
            >
              {saving ? 'Menyimpan...' : editingArchive ? 'Simpan Perubahan' : 'Simpan Arsip'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
