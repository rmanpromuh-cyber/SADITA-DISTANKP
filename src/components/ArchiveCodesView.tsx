import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Pencil, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { ARCHIVE_LIMITS, DEFAULT_KODE_PRESETS, sanitizeText } from '../lib/validation';
import type { ArchiveCodeRecord, ArchiveRecord } from '../types/archive';

interface ArchiveCodesViewProps {
  archiveCodes: ArchiveCodeRecord[];
  archives: ArchiveRecord[];
  canEdit: boolean;
  canDelete: boolean;
  onSaveCode: (
    payload: {
      kode: string;
      indeks: string;
      kategori: string;
      keterangan: string;
      aktif: boolean;
    },
    editingCode: ArchiveCodeRecord | null,
    syncExistingArchives: boolean,
  ) => Promise<void>;
  onDeleteCode: (code: ArchiveCodeRecord) => Promise<void>;
  onSeedDefaultCodes: () => Promise<void>;
}

export function ArchiveCodesView({
  archiveCodes,
  archives,
  canEdit,
  canDelete,
  onSaveCode,
  onDeleteCode,
  onSeedDefaultCodes,
}: ArchiveCodesViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<ArchiveCodeRecord | null>(null);

  const [kode, setKode] = useState('');
  const [indeks, setIndeks] = useState('');
  const [kategori, setKategori] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [aktif, setAktif] = useState(true);
  const [syncExisting, setSyncExisting] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const usageMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of archives) {
      const key = `${a.kode}::${a.indeks}`.toLowerCase();
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [archives]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return archiveCodes.filter((c) => {
      if (!q) return true;
      return (
        c.kode.toLowerCase().includes(q) ||
        c.indeks.toLowerCase().includes(q) ||
        c.kategori.toLowerCase().includes(q) ||
        c.keterangan.toLowerCase().includes(q)
      );
    });
  }, [archiveCodes, search]);

  const openCreate = () => {
    setEditingCode(null);
    setKode('');
    setIndeks('');
    setKategori('Umum');
    setKeterangan('');
    setAktif(true);
    setSyncExisting(false);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (item: ArchiveCodeRecord) => {
    setEditingCode(item);
    setKode(item.kode);
    setIndeks(item.indeks);
    setKategori(item.kategori);
    setKeterangan(item.keterangan);
    setAktif(item.aktif);
    setSyncExisting(true);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanKode = sanitizeText(kode, ARCHIVE_LIMITS.kodeMax);
    const cleanIndeks = sanitizeText(indeks, ARCHIVE_LIMITS.indeksMax);
    const cleanKategori = sanitizeText(kategori, ARCHIVE_LIMITS.codeKategoriMax);
    const cleanKeterangan = sanitizeText(keterangan, ARCHIVE_LIMITS.codeKeteranganMax);

    if (!cleanKode || !cleanIndeks || !cleanKategori) {
      setErrorMsg('Kode, Indeks, dan Kategori wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      await onSaveCode(
        {
          kode: cleanKode,
          indeks: cleanIndeks,
          kategori: cleanKategori,
          keterangan: cleanKeterangan,
          aktif,
        },
        editingCode,
        Boolean(editingCode) && syncExisting,
      );
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan kode arsip.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      await onSeedDefaultCodes();
    } finally {
      setSeeding(false);
    }
  };

  const affectedArchiveCount = editingCode
    ? archives.filter(
        (a) =>
          a.kode.trim().toLowerCase() === editingCode.kode.trim().toLowerCase() &&
          a.indeks.trim().toLowerCase() === editingCode.indeks.trim().toLowerCase(),
      ).length
    : 0;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Master Kode Klasifikasi Arsip</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Kelola daftar kode dan indeks resmi. Perubahan kode dapat disinkronkan otomatis ke data
            arsip terkait.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && archiveCodes.length === 0 && (
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={seeding}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-emerald-800" />
              <span>{seeding ? 'Memuat...' : `Muat ${DEFAULT_KODE_PRESETS.length} Kode Standar`}</span>
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={openCreate}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kode Arsip</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, indeks, kategori, atau keterangan..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {archiveCodes.length === 0
              ? 'Belum ada master kode klasifikasi tersimpan. Klik "Muat Kode Standar" atau tambah kode baru.'
              : 'Tidak ada kode arsip yang sesuai dengan pencarian.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-3">Kode</th>
                  <th className="py-3 px-3">Indeks</th>
                  <th className="py-3 px-3">Kategori</th>
                  <th className="py-3 px-3">Keterangan</th>
                  <th className="py-3 px-3 text-right">Dipakai</th>
                  <th className="py-3 px-3">Status</th>
                  {(canEdit || canDelete) && <th className="py-3 px-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => {
                  const usedCount =
                    usageMap.get(`${item.kode}::${item.indeks}`.toLowerCase()) ?? 0;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {item.kode}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{item.indeks}</td>
                      <td className="py-3 px-3 text-slate-700">{item.kategori}</td>
                      <td className="py-3 px-3 text-xs text-slate-600 max-w-sm">
                        {item.keterangan || '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {usedCount} arsip
                      </td>
                      <td className="py-3 px-3 text-xs font-semibold">
                        {item.aktif ? (
                          <span className="inline-flex items-center gap-1 text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Aktif</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">Nonaktif</span>
                        )}
                      </td>
                      {(canEdit || canDelete) && (
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="p-2 rounded-lg text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                                title="Edit Kode"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => onDeleteCode(item)}
                                className="p-2 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                                title="Hapus Kode"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-lg">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingCode ? 'Edit Kode Klasifikasi Arsip' : 'Tambah Kode Klasifikasi Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                    placeholder="Contoh: 027"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Indeks Surat / Masalah
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={ARCHIVE_LIMITS.indeksMax}
                    value={indeks}
                    onChange={(e) => setIndeks(e.target.value)}
                    placeholder="Contoh: Pengadaan"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                <input
                  type="text"
                  required
                  maxLength={ARCHIVE_LIMITS.codeKategoriMax}
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  placeholder="Contoh: Perlengkapan & Pengadaan"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan
                </label>
                <textarea
                  rows={3}
                  maxLength={ARCHIVE_LIMITS.codeKeteranganMax}
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Catatan cakupan arsip untuk kode ini..."
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aktif}
                  onChange={(e) => setAktif(e.target.checked)}
                  className="w-4 h-4 accent-emerald-800 rounded"
                />
                <span>Kode aktif digunakan pada form input arsip</span>
              </label>

              {editingCode && affectedArchiveCount > 0 && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncExisting}
                    onChange={(e) => setSyncExisting(e.target.checked)}
                    className="w-4 h-4 accent-emerald-800 rounded mt-0.5"
                  />
                  <span>
                    Perbarui otomatis kode dan indeks pada{' '}
                    <strong className="font-mono">{affectedArchiveCount}</strong> arsip yang saat ini
                    memakai pasangan{' '}
                    <strong className="font-mono">
                      {editingCode.kode} · {editingCode.indeks}
                    </strong>
                    .
                  </span>
                </label>
              )}

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-sm font-semibold text-white cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Kode'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
